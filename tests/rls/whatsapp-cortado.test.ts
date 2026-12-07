import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asAdmin } from "./helpers";
import { setupScenario, teardownScenario, type Scenario } from "./fixtures";

/**
 * A linked WhatsApp that gets cut off and comes back.
 *
 * The server leaves the status as «connected» (the dispatcher picks the
 * channel from it) and writes a message on the session instead. That message
 * is what has to reach the team, and its clearing is the «it's back».
 */

let s: Scenario;

async function avisos(kind: string): Promise<number> {
  return asAdmin(async (c) => {
    const { rows } = await c.query(
      `select count(*)::int as n from public.team_alerts where tenant_id = $1 and kind = $2`,
      [s.tenantA, kind],
    );
    return rows[0].n as number;
  });
}

async function sesion(fields: { status?: string; error_message?: string | null }) {
  await asAdmin((c) =>
    c.query(
      `update public.baileys_sessions
          set status = coalesce($2, status),
              error_message = $3
        where tenant_id = $1`,
      [s.tenantA, fields.status ?? null, fields.error_message ?? null],
    ),
  );
}

beforeAll(async () => {
  s = await setupScenario("wacut");
  await asAdmin(async (c) => {
    await c.query(
      `insert into public.push_subscriptions (tenant_id, user_id, endpoint, p256dh, auth)
       values ($1, $2, 'https://push.test/wacut', 'clave-p256dh', 'clave-auth')
       on conflict (endpoint) do nothing`,
      [s.tenantA, s.owner],
    );
    await c.query(
      `insert into public.baileys_sessions (tenant_id, status) values ($1, 'connected')
       on conflict (tenant_id) do update set status = 'connected', error_message = null`,
      [s.tenantA],
    );
  });
});

afterAll(async () => {
  await asAdmin(async (c) => {
    await c.query(`delete from public.team_alerts where tenant_id = $1`, [s.tenantA]);
    await c.query(`delete from public.baileys_sessions where tenant_id = $1`, [s.tenantA]);
    await c.query(`delete from public.push_subscriptions where tenant_id = $1`, [s.tenantA]);
  });
  await teardownScenario(s);
});

describe("WhatsApp vinculado que se corta", () => {
  it("avisa cuando aparece el corte, con la sesión todavía conectada", async () => {
    await sesion({ error_message: "Se cortó la conexión con WhatsApp." });
    expect(await avisos("whatsapp_cortado")).toBe(1);
  });

  it("no repite el aviso si el mensaje se vuelve a escribir igual", async () => {
    await sesion({ error_message: "Se cortó la conexión con WhatsApp." });
    expect(await avisos("whatsapp_cortado")).toBe(1);
  });

  it("avisa que volvió cuando se borra el mensaje", async () => {
    await sesion({ error_message: null });
    expect(await avisos("whatsapp_volvio")).toBe(1);
  });

  it("un escaneo nuevo (de «connecting» a «connected») no avisa nada", async () => {
    await sesion({ status: "connecting", error_message: "El código venció." });
    await sesion({ status: "connected", error_message: null });
    expect(await avisos("whatsapp_volvio")).toBe(1);
    expect(await avisos("whatsapp_cortado")).toBe(1);
  });
});
