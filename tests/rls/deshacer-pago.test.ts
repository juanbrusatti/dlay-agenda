import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PoolClient } from "pg";
import { asAdmin, asUser, createAuthUser } from "./helpers";
import { setupScenario, teardownScenario, type Scenario } from "./fixtures";

/**
 * Undoing a manual payment loaded by mistake, from the platform panel.
 *
 * The case that started it: a Mercado Pago payment registers itself, a manual
 * one is loaded on top, and the account ends up covered two months.
 */

let s: Scenario;
let plataforma: string;
const correoPlataforma = "plataforma-deshacer@dlay.test";
const sueltos: string[] = [];

async function negocioNuevo(c: PoolClient, nombre: string): Promise<string> {
  const { rows } = await c.query(
    `insert into public.tenants (name, slug)
     values ($1, 'dsh-' || substr(md5(random()::text), 1, 10)) returning id`,
    [nombre],
  );
  sueltos.push(rows[0].id);
  return rows[0].id as string;
}

async function hasta(c: PoolClient, t: string): Promise<number> {
  const { rows } = await c.query(
    `select paid_until from public.billing_settings where tenant_id = $1`, [t],
  );
  return new Date(rows[0].paid_until).getTime();
}

async function ultimoPago(c: PoolClient, t: string) {
  const { rows } = await c.query(
    `select id, source from public.subscription_payments
      where tenant_id = $1 order by created_at desc limit 1`, [t],
  );
  return rows[0] as { id: string; source: string } | undefined;
}

beforeAll(async () => {
  s = await setupScenario("dsh");
  plataforma = await createAuthUser(correoPlataforma, "Dlay Plataforma");
  await asAdmin((c) =>
    c.query(`insert into public.platform_admins (user_id) values ($1)`, [plataforma]),
  );
});

afterAll(async () => {
  await asAdmin(async (c) => {
    for (const id of sueltos) {
      await c.query(`delete from public.tenants where id = $1`, [id]);
    }
    await c.query(`delete from auth.users where email = $1`, [correoPlataforma]);
  });
  await teardownScenario(s);
});

describe("deshacer un pago cargado a mano", () => {
  it("el manual cargado encima de Mercado Pago se deshace y vuelve a la fecha de Mercado Pago", async () => {
    const t = await asAdmin((c) => negocioNuevo(c, "Doble Pago"));
    const { conMp, manual } = await asAdmin(async (c) => {
      await c.query(
        `select public.rpc_mercadopago_suscripcion($1, $2, 1000000)`,
        [`sus:${t}:2026-11-28`, `mp-${t}`],
      );
      const conMp = await hasta(c, t);
      await c.query(`select app.registrar_pago_suscripcion($1, 1000000, 'manual', null, 'Transferencia')`, [t]);
      return { conMp, manual: await ultimoPago(c, t) };
    });

    // The duplicate added 30 more days.
    expect(await asAdmin((c) => hasta(c, t))).toBe(conMp + 30 * 86_400_000);

    const r = await asUser(plataforma, async (c) =>
      (await c.query(`select public.platform_deshacer_pago($1) as r`, [manual!.id])).rows[0].r);

    // asUser rolls its transaction back, so the answer is what is checked.
    expect(r.ok).toBe(true);
    expect(new Date(r.cubre_hasta).getTime()).toBe(conMp);
  });

  it("sin otros pagos, vuelve al fin de la prueba", async () => {
    const t = await asAdmin((c) => negocioNuevo(c, "Primer Pago"));
    const { prueba, pago } = await asAdmin(async (c) => {
      const prueba = await hasta(c, t);
      await c.query(`select app.registrar_pago_suscripcion($1, 1000000, 'manual')`, [t]);
      return { prueba, pago: await ultimoPago(c, t) };
    });

    const r = await asUser(plataforma, async (c) =>
      (await c.query(`select public.platform_deshacer_pago($1) as r`, [pago!.id])).rows[0].r);

    expect(r.ok).toBe(true);
    expect(new Date(r.cubre_hasta).getTime()).toBe(prueba);
  });

  it("un pago de Mercado Pago no se deshace", async () => {
    const t = await asAdmin((c) => negocioNuevo(c, "Solo Mercado Pago"));
    const pago = await asAdmin(async (c) => {
      await c.query(
        `select public.rpc_mercadopago_suscripcion($1, $2, 1000000)`,
        [`sus:${t}:2026-11-28`, `mp2-${t}`],
      );
      return ultimoPago(c, t);
    });

    const r = await asUser(plataforma, async (c) =>
      (await c.query(`select public.platform_deshacer_pago($1) as r`, [pago!.id])).rows[0].r);

    expect(r.ok).toBe(false);
    expect((await asAdmin((c) => ultimoPago(c, t)))?.id).toBe(pago!.id);
  });

  it("solo el último: uno del medio no se toca", async () => {
    const t = await asAdmin((c) => negocioNuevo(c, "Dos Manuales"));
    const primero = await asAdmin(async (c) => {
      await c.query(`select app.registrar_pago_suscripcion($1, 1000000, 'manual')`, [t]);
      const p = await ultimoPago(c, t);
      // A later payment, a moment after.
      await c.query(`select pg_sleep(0.01)`);
      await c.query(`select app.registrar_pago_suscripcion($1, 1000000, 'manual')`, [t]);
      return p;
    });

    const r = await asUser(plataforma, async (c) =>
      (await c.query(`select public.platform_deshacer_pago($1) as r`, [primero!.id])).rows[0].r);

    expect(r.ok).toBe(false);
  });

  it("solo Dlay puede deshacer", async () => {
    const pago = await asAdmin(async (c) => {
      await c.query(`select app.registrar_pago_suscripcion($1, 1000000, 'manual')`, [s.tenantA]);
      return ultimoPago(c, s.tenantA);
    });

    const r = await asUser(s.owner, async (c) =>
      (await c.query(`select public.platform_deshacer_pago($1) as r`, [pago!.id])).rows[0].r);

    expect(r.ok).toBe(false);
    expect((await asAdmin((c) => ultimoPago(c, s.tenantA)))?.id).toBe(pago!.id);
    await asAdmin((c) =>
      c.query(`delete from public.subscription_payments where tenant_id = $1`, [s.tenantA]));
  });
});
