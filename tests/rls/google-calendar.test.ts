import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PoolClient } from "pg";
import { asAdmin, asUser } from "./helpers";
import { setupScenario, teardownScenario, type Scenario } from "./fixtures";

/**
 * The Google Calendar connection, on the database side: which appointments
 * get queued, who can see what, and what the dispatcher's answers do.
 */

let s: Scenario;
let branchA: string;
let cliente: string;
let servicio: string;

async function turno(c: PoolClient, horas: number, status = "pending"): Promise<string> {
  // An appointment needs at least one service, checked at commit.
  await c.query("begin");
  const { rows } = await c.query(
    `insert into public.appointments
       (tenant_id, branch_id, client_id, starts_at, ends_at, blocks_until, status, source)
     values ($1, $2, $3,
       now() + make_interval(hours => $4),
       now() + make_interval(hours => $4, mins => 40),
       now() + make_interval(hours => $4, mins => 40),
       $5::public.appointment_status, 'staff')
     returning id`,
    [s.tenantA, branchA, cliente, horas, status],
  );
  await c.query(
    `insert into public.appointment_services
       (tenant_id, appointment_id, service_id, duration_minutes, buffer_minutes, price_cents, position)
     values ($1, $2, $3, 40, 0, 100000, 0)`,
    [s.tenantA, rows[0].id, servicio],
  );
  await c.query("commit");
  return rows[0].id as string;
}

async function enCola(c: PoolClient): Promise<string[]> {
  const { rows } = await c.query(
    `select appointment_id from public.google_calendar_sync where tenant_id = $1`,
    [s.tenantA],
  );
  return rows.map((r) => r.appointment_id as string);
}

async function conectar(c: PoolClient) {
  await c.query(
    `select public.rpc_google_conectar($1, 'mariela@gmail.com', 'cal-1', 'cifrado', $2)`,
    [s.tenantA, s.owner],
  );
}

beforeAll(async () => {
  s = await setupScenario("gcal");
  await asAdmin(async (c) => {
    const { rows: b } = await c.query(
      `select id from public.branches where tenant_id = $1 and is_default`,
      [s.tenantA],
    );
    branchA = b[0].id as string;
    const { rows: cl } = await c.query(
      `insert into public.clients (tenant_id, first_name, last_name)
       values ($1, 'Ana', 'Pérez') returning id`,
      [s.tenantA],
    );
    cliente = cl[0].id as string;
    const { rows: sv } = await c.query(
      `insert into public.services (tenant_id, name, duration_minutes, capacity, price_mode, price_cents)
       values ($1, 'Limpieza gcal', 40, 1, 'fixed', 100000) returning id`,
      [s.tenantA],
    );
    servicio = sv[0].id as string;
  });
});

beforeEach(async () => {
  await asAdmin(async (c) => {
    await c.query(`delete from public.google_calendar where tenant_id = $1`, [s.tenantA]);
    await c.query(`delete from public.google_calendar_sync where tenant_id = $1`, [s.tenantA]);
    await c.query(`delete from public.appointments where tenant_id = $1`, [s.tenantA]);
  });
});

afterAll(async () => {
  await asAdmin(async (c) => {
    await c.query(`delete from public.google_calendar where tenant_id = $1`, [s.tenantA]);
    await c.query(`delete from public.appointments where tenant_id = $1`, [s.tenantA]);
    await c.query(`delete from public.team_alerts where tenant_id = $1`, [s.tenantA]);
  });
  await teardownScenario(s);
});

describe("qué entra a la cola", () => {
  it("sin conectar, nada", async () => {
    const cola = await asAdmin(async (c) => {
      await turno(c, 24);
      return enCola(c);
    });
    expect(cola).toHaveLength(0);
  });

  it("al conectar entran los turnos que vienen, no los cancelados", async () => {
    const r = await asAdmin(async (c) => {
      const vigente = await turno(c, 24);
      await turno(c, 30, "pending");
      const { rows } = await c.query(
        `update public.appointments set status = 'cancelled', cancelled_at = now()
          where id = (select id from public.appointments where tenant_id = $1 and id <> $2 limit 1)
          returning id`,
        [s.tenantA, vigente],
      );
      await conectar(c);
      return { cola: await enCola(c), vigente, cancelado: rows[0].id };
    });
    expect(r.cola).toContain(r.vigente);
    expect(r.cola).not.toContain(r.cancelado);
  });

  it("conectado, un turno nuevo o cancelado entra solo", async () => {
    const r = await asAdmin(async (c) => {
      await conectar(c);
      const id = await turno(c, 48);
      await c.query(`delete from public.google_calendar_sync where appointment_id = $1`, [id]);
      await c.query(
        `update public.appointments set status = 'cancelled', cancelled_at = now() where id = $1`,
        [id],
      );
      return { cola: await enCola(c), id };
    });
    expect(r.cola).toContain(r.id);
  });
});

describe("lo que hace el emisor", () => {
  it("toma el turno con lo que necesita el evento", async () => {
    const r = await asAdmin(async (c) => {
      await conectar(c);
      await turno(c, 24);
      const { rows } = await c.query(`select * from public.rpc_google_tomar(10)`);
      return rows;
    });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ calendar_id: "cal-1", refresh_token: "cifrado", cliente: "Ana Pérez" });
  });

  it("si el turno cambió mientras se escribía, queda en la cola", async () => {
    const r = await asAdmin(async (c) => {
      await conectar(c);
      const id = await turno(c, 24);
      await c.query(`select * from public.rpc_google_tomar(10)`);
      // Moved while the dispatcher was talking to Google.
      await c.query(`update public.appointments set notes = 'movido' where id = $1`, [id]);
      await c.query(`select public.rpc_google_resultado($1, true)`, [id]);
      const cola = await enCola(c);
      // And the next time it's done for good.
      await c.query(`select * from public.rpc_google_tomar(10)`);
      await c.query(`select public.rpc_google_resultado($1, true)`, [id]);
      return { cola, despues: await enCola(c), id };
    });
    expect(r.cola).toContain(r.id);
    expect(r.despues).toHaveLength(0);
  });

  it("si Google quitó el acceso, queda desconectado y avisa al equipo", async () => {
    const r = await asAdmin(async (c) => {
      await c.query(
        `insert into public.push_subscriptions (tenant_id, user_id, endpoint, p256dh, auth)
         values ($1, $2, 'https://push.test/gcal', 'k', 'a') on conflict (endpoint) do nothing`,
        [s.tenantA, s.owner],
      );
      await conectar(c);
      const id = await turno(c, 24);
      await c.query(`select * from public.rpc_google_tomar(10)`);
      await c.query(`select public.rpc_google_resultado($1, false, 'Google quitó el acceso.', true)`, [id]);
      const { rows: g } = await c.query(`select status from public.google_calendar where tenant_id = $1`, [s.tenantA]);
      const { rows: a } = await c.query(
        `select count(*)::int as n from public.team_alerts where tenant_id = $1 and kind = 'google_caido'`,
        [s.tenantA],
      );
      await c.query(`delete from public.push_subscriptions where endpoint = 'https://push.test/gcal'`);
      return { estado: g[0].status, avisos: a[0].n };
    });
    expect(r.estado).toBe("error");
    expect(r.avisos).toBe(1);
  });
});

describe("quién ve qué", () => {
  it("nadie lee el token, ni la titular", async () => {
    await asAdmin(conectar);
    const filas = await asUser(s.owner, async (c) => {
      try {
        const { rows } = await c.query(`select refresh_token from public.google_calendar`);
        return rows.length;
      } catch {
        return -1;
      }
    });
    expect(filas).toBeLessThanOrEqual(0);
  });

  it("la titular ve el estado, sin el token; el profesional no", async () => {
    await asAdmin(conectar);
    const titular = await asUser(s.owner, async (c) =>
      (await c.query(`select public.google_calendar_estado($1) as e`, [s.tenantA])).rows[0].e);
    const staff = await asUser(s.staff, async (c) =>
      (await c.query(`select public.google_calendar_estado($1) as e`, [s.tenantA])).rows[0].e);
    expect(titular).toMatchObject({ email: "mariela@gmail.com", estado: "active" });
    expect(JSON.stringify(titular)).not.toContain("cifrado");
    expect(staff).toBeNull();
  });

  it("un usuario no puede llamar a las funciones del emisor", async () => {
    const r = await asUser(s.owner, async (c) => {
      try {
        await c.query(`select * from public.rpc_google_tomar(10)`);
        return "pudo";
      } catch {
        return "no";
      }
    });
    expect(r).toBe("no");
  });
});
