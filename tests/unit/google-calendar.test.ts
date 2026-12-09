import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cifrar, descifrar } from "../../src/lib/google/cripto";
import { sincronizarGoogle } from "../../supabase/functions/_shared/google";

/**
 * Writing appointments to the business's Google Calendar, with Google and the
 * database faked: what is sent where, and what is reported back.
 */

const CLAVE = Buffer.from(new Uint8Array(32).fill(7)).toString("base64");
const TURNO = "11111111-2222-3333-4444-555555555555";
const ID_EVENTO = "11111111222233334444555555555555";

type Llamada = { url: string; method: string; body?: unknown };
let llamadas: Llamada[];
let respuestas: Array<(c: Llamada) => Response | undefined>;

function fila(extra: Record<string, unknown> = {}) {
  return {
    appointment_id: TURNO,
    tenant_id: "t1",
    calendar_id: "cal@group.calendar.google.com",
    refresh_token: "",
    time_zone: "America/Argentina/Cordoba",
    starts_at: "2026-12-10T13:00:00+00:00",
    ends_at: "2026-12-10T14:00:00+00:00",
    status: "pending",
    notes: null,
    cliente: "Ana Pérez",
    telefono: "+5493580000000",
    servicios: "Limpieza facial",
    ...extra,
  };
}

function base(filas: unknown[]) {
  const resultados: Array<Record<string, unknown>> = [];
  const supabase = {
    rpc: vi.fn(async (nombre: string, args: Record<string, unknown>) => {
      if (nombre === "rpc_google_tomar") return { data: filas, error: null };
      resultados.push(args);
      return { data: null, error: null };
    }),
  };
  return { supabase, resultados };
}

beforeEach(async () => {
  llamadas = [];
  respuestas = [];
  vi.stubGlobal("Deno", {
    env: {
      get: (k: string) =>
        ({ GOOGLE_TOKEN_KEY: CLAVE, GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secreto" })[k],
    },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const c: Llamada = {
        url,
        method: init.method ?? "GET",
        body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
      };
      llamadas.push(c);
      if (url.startsWith("https://oauth2.googleapis.com/token")) {
        return Response.json({ access_token: "acceso" });
      }
      for (const r of respuestas) {
        const res = r(c);
        if (res) return res;
      }
      return Response.json({}, { status: 200 });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function conToken(extra: Record<string, unknown> = {}) {
  return fila({ refresh_token: await cifrar("refresh-real", CLAVE), ...extra });
}

describe("cifrado del token", () => {
  it("lo que cifra la app lo descifra la función de Supabase", async () => {
    const cifrado = await cifrar("refresh-real", CLAVE);
    expect(cifrado).not.toContain("refresh-real");
    expect(await descifrar(cifrado, CLAVE)).toBe("refresh-real");

    const { supabase } = base([await conToken()]);
    await sincronizarGoogle(supabase as never);
    const pedido = llamadas.find((c) => c.url.startsWith("https://oauth2.googleapis.com/token"));
    expect(pedido).toBeTruthy();
  });
});

describe("escribir el turno en Google", () => {
  it("actualiza el evento con el id del turno, sin recordatorios de Google", async () => {
    const { supabase, resultados } = base([await conToken()]);
    const r = await sincronizarGoogle(supabase as never);

    const put = llamadas.find((c) => c.method === "PUT");
    expect(put?.url).toContain(`/events/${ID_EVENTO}`);
    expect(put?.body).toMatchObject({
      id: ID_EVENTO,
      summary: "Ana Pérez · Limpieza facial",
      start: { dateTime: "2026-12-10T13:00:00+00:00", timeZone: "America/Argentina/Cordoba" },
      reminders: { useDefault: false },
    });
    expect(r.google).toBe(1);
    expect(resultados[0]).toMatchObject({ p_appointment: TURNO, p_ok: true });
  });

  it("si no existe todavía, lo crea", async () => {
    respuestas.push((c) => (c.method === "PUT" ? new Response("", { status: 404 }) : undefined));
    const { supabase } = base([await conToken()]);
    await sincronizarGoogle(supabase as never);

    const post = llamadas.find((c) => c.method === "POST" && c.url.endsWith("/events"));
    expect(post?.body).toMatchObject({ id: ID_EVENTO });
  });

  it("un turno cancelado se borra, y si ya no estaba da igual", async () => {
    respuestas.push((c) => (c.method === "DELETE" ? new Response("", { status: 410 }) : undefined));
    const { supabase, resultados } = base([await conToken({ status: "cancelled" })]);
    await sincronizarGoogle(supabase as never);

    expect(llamadas.some((c) => c.method === "DELETE" && c.url.endsWith(`/events/${ID_EVENTO}`))).toBe(true);
    expect(resultados[0]).toMatchObject({ p_ok: true });
  });

  it("los confirmados van en verde", async () => {
    const { supabase } = base([await conToken({ status: "confirmed" })]);
    await sincronizarGoogle(supabase as never);
    expect(llamadas.find((c) => c.method === "PUT")?.body).toMatchObject({ colorId: "2" });
  });

  it("un error pasajero de Google se reintenta, sin desconectar", async () => {
    respuestas.push((c) => (c.method === "PUT" ? new Response("lento", { status: 503 }) : undefined));
    const { supabase, resultados } = base([await conToken()]);
    await sincronizarGoogle(supabase as never);
    expect(resultados[0]).toMatchObject({ p_ok: false, p_desconectar: false });
  });

  it("si la persona quitó el acceso, se marca desconectado", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: "invalid_grant" }, { status: 400 })),
    );
    const { supabase, resultados } = base([await conToken()]);
    await sincronizarGoogle(supabase as never);
    expect(resultados[0]).toMatchObject({ p_ok: false, p_desconectar: true });
  });

  it("pide un solo token por negocio aunque haya varios turnos", async () => {
    const otro = await conToken({ appointment_id: "99999999-2222-3333-4444-555555555555" });
    const { supabase } = base([await conToken(), otro]);
    await sincronizarGoogle(supabase as never);
    expect(llamadas.filter((c) => c.url.startsWith("https://oauth2.googleapis.com/token"))).toHaveLength(1);
  });
});
