import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PoolClient } from "pg";
import { asAdmin } from "./helpers";
import { setupScenario, teardownScenario, type Scenario } from "./fixtures";

/**
 * Reminders wait for the business's WhatsApp to come back instead of
 * spending their attempts while it's disconnected (2026-12-09).
 */

let s: Scenario;
let branchA: string;
let cliente: string;
let servicio: string;
let semana: string;
let diaAntes: string;

async function turno(c: PoolClient, horas: number): Promise<string> {
  const minutos = Math.round(horas * 60);
  await c.query("begin");
  const { rows } = await c.query(
    `insert into public.appointments
       (tenant_id, branch_id, client_id, starts_at, ends_at, blocks_until, status, source)
     values ($1, $2, $3,
       now() + make_interval(mins => $4),
       now() + make_interval(mins => $4 + 40),
       now() + make_interval(mins => $4 + 40),
       'pending', 'staff')
     returning id`,
    [s.tenantA, branchA, cliente, minutos],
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

async function aviso(c: PoolClient, turnoId: string, regla: string, intentos = 1): Promise<string> {
  const { rows } = await c.query(
    `insert into public.message_jobs
       (tenant_id, client_id, appointment_id, rule_id, channel, scheduled_for, status, attempts, dedupe_key)
     values ($1, $2, $3, $4, 'whatsapp', now() - interval '1 minute', 'sending', $5, gen_random_uuid()::text)
     returning id`,
    [s.tenantA, cliente, turnoId, regla, intentos],
  );
  return rows[0].id as string;
}

async function terminar(c: PoolClient, id: string, opciones: { esperar?: boolean; permanente?: boolean } = {}) {
  await c.query(
    `select public.rpc_finish_job($1, false, null, null, null, 'Tu WhatsApp no está conectado.', false, $2, $3)`,
    [id, opciones.permanente ?? false, opciones.esperar ?? false],
  );
  const { rows } = await c.query(
    `select status, attempts, skip_reason, scheduled_for > now() as despues from public.message_jobs where id = $1`,
    [id],
  );
  return rows[0] as { status: string; attempts: number; skip_reason: string | null; despues: boolean };
}

beforeAll(async () => {
  s = await setupScenario("esp");
  await asAdmin(async (c) => {
    const { rows: b } = await c.query(
      `select id from public.branches where tenant_id = $1 and is_default`, [s.tenantA]);
    branchA = b[0].id as string;
    const { rows: cl } = await c.query(
      `insert into public.clients (tenant_id, first_name, phone_e164) values ($1, 'Ana', '+5493580000001') returning id`,
      [s.tenantA]);
    cliente = cl[0].id as string;
    const { rows: sv } = await c.query(
      `insert into public.services (tenant_id, name, duration_minutes, capacity, price_mode, price_cents)
       values ($1, 'Facial esp', 40, 1, 'fixed', 100000) returning id`, [s.tenantA]);
    servicio = sv[0].id as string;
    const regla = async (offset: number) =>
      (await c.query(
        `insert into public.reminder_rules (tenant_id, name, enabled, trigger, offset_minutes)
         values ($1, 'Regla ' || gen_random_uuid(), false, 'before_appointment', $2) returning id`,
        [s.tenantA, offset])).rows[0].id as string;
    semana = await regla(-10080);
    diaAntes = await regla(-1440);
  });
});

beforeEach(async () => {
  await asAdmin(async (c) => {
    await c.query(`delete from public.message_jobs where tenant_id = $1`, [s.tenantA]);
    await c.query(`delete from public.appointments where tenant_id = $1`, [s.tenantA]);
  });
});

afterAll(async () => {
  await asAdmin(async (c) => {
    await c.query(`delete from public.message_jobs where tenant_id = $1`, [s.tenantA]);
    await c.query(`delete from public.appointments where tenant_id = $1`, [s.tenantA]);
  });
  await teardownScenario(s);
});

describe("con el WhatsApp desconectado", () => {
  it("el aviso espera sin gastar intentos, aunque ya lleve tres", async () => {
    const r = await asAdmin(async (c) => {
      const t = await turno(c, 72);
      return terminar(c, await aviso(c, t, semana, 3), { esperar: true });
    });
    expect(r.status).toBe("pending");
    expect(r.attempts).toBe(2);
    expect(r.despues).toBe(true);
  });

  it("a menos de una hora del turno ya no sirve: falla", async () => {
    const r = await asAdmin(async (c) => {
      const t = await turno(c, 0.5);
      return terminar(c, await aviso(c, t, diaAntes), { esperar: true });
    });
    expect(r.status).toBe("failed");
  });

  it("si ya toca el aviso siguiente del mismo turno, este no sale", async () => {
    const r = await asAdmin(async (c) => {
      const t = await turno(c, 20);
      const viejo = await aviso(c, t, semana);
      await c.query(
        `insert into public.message_jobs
           (tenant_id, client_id, appointment_id, rule_id, channel, scheduled_for, dedupe_key)
         values ($1, $2, $3, $4, 'whatsapp', now() - interval '1 minute', gen_random_uuid()::text)`,
        [s.tenantA, cliente, t, diaAntes]);
      return terminar(c, viejo, { esperar: true });
    });
    expect(r.status).toBe("skipped");
    expect(r.skip_reason).toContain("aviso siguiente");
  });
});

describe("lo de siempre no cambia", () => {
  it("otro error pasajero, al tercer intento, falla", async () => {
    const r = await asAdmin(async (c) => {
      const t = await turno(c, 72);
      return terminar(c, await aviso(c, t, semana, 3));
    });
    expect(r.status).toBe("failed");
  });

  it("un error permanente falla en el acto", async () => {
    const r = await asAdmin(async (c) => {
      const t = await turno(c, 72);
      return terminar(c, await aviso(c, t, semana), { permanente: true, esperar: true });
    });
    expect(r.status).toBe("failed");
  });
});
