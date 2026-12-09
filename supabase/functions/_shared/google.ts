/**
 * Only what this module uses of the Supabase client. Kept local (not the jsr
 * import) so the unit tests, which run in Node, can load this file too.
 */
type Rpc = {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

/** Deno.env, without depending on Deno's types (same reason). */
function env(nombre: string): string | undefined {
  return (globalThis as unknown as { Deno: { env: { get(k: string): string | undefined } } }).Deno.env.get(nombre);
}

/**
 * Writes the appointments to each business's «Dlay · Turnos» Google Calendar.
 *
 * Runs inside the dispatcher (every minute, and woken right away when the
 * queue gets something), so it needs no scheduled job of its own. It takes
 * what's due in `google_calendar_sync`, and for each appointment:
 *   - cancelled → deletes the event;
 *   - anything else → creates it, or updates it if it already exists.
 *
 * The event id is the appointment id without dashes (Google accepts
 * lowercase hex), so retrying never duplicates an event.
 *
 * The refresh token comes encrypted (AES-GCM, base64 of IV + ciphertext);
 * src/lib/google/cripto.ts writes the same format.
 */

type Fila = {
  appointment_id: string;
  tenant_id: string;
  calendar_id: string | null;
  refresh_token: string;
  time_zone: string;
  starts_at: string;
  ends_at: string;
  status: string;
  notes: string | null;
  cliente: string;
  telefono: string | null;
  servicios: string | null;
};

type Resultado = { ok: true } | { ok: false; error: string; desconectar?: boolean };

const API = "https://www.googleapis.com/calendar/v3";

function base64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function descifrar(b64: string, claveB64: string): Promise<string> {
  const todo = base64(b64);
  const clave = await crypto.subtle.importKey("raw", base64(claveB64), "AES-GCM", false, ["decrypt"]);
  const claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: todo.slice(0, 12) }, clave, todo.slice(12));
  return new TextDecoder().decode(claro);
}

/** An access token from the refresh token. Null + gone when Google revoked it. */
async function tokenDeAcceso(refresh: string): Promise<{ token?: string; revocado?: boolean; error?: string }> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refresh,
      client_id: env("GOOGLE_CLIENT_ID")!,
      client_secret: env("GOOGLE_CLIENT_SECRET")!,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.access_token) return { token: data.access_token };
  // invalid_grant: the person removed the access, or the token expired for good.
  if (data.error === "invalid_grant") {
    return { revocado: true, error: "Google quitó el acceso al calendario." };
  }
  return { error: `Google no dio acceso (${res.status} ${data.error ?? ""}).` };
}

function evento(f: Fila) {
  const titulo = f.servicios ? `${f.cliente} · ${f.servicios}` : f.cliente;
  const detalle = [
    f.telefono ? `Tel: ${f.telefono}` : null,
    f.notes ? `Nota: ${f.notes}` : null,
    f.status === "confirmed" ? "Confirmado por el cliente." : null,
    "Cargado en Dlay Agenda. Los cambios se hacen en Dlay.",
  ].filter(Boolean).join("\n");

  return {
    id: f.appointment_id.replace(/-/g, ""),
    summary: titulo,
    description: detalle,
    start: { dateTime: f.starts_at, timeZone: f.time_zone },
    end: { dateTime: f.ends_at, timeZone: f.time_zone },
    // Business appointments shouldn't ping the phone a second time: Dlay
    // already sends its own reminders. Default reminders stay off.
    reminders: { useDefault: false },
    // Confirmed appointments in green (Google's «Sage»), the rest in the
    // calendar's own color.
    ...(f.status === "confirmed" ? { colorId: "2" } : {}),
  };
}

async function escribir(f: Fila, token: string): Promise<Resultado> {
  if (!f.calendar_id) return { ok: false, error: "Falta el calendario." };
  const cal = `${API}/calendars/${encodeURIComponent(f.calendar_id)}/events`;
  const id = f.appointment_id.replace(/-/g, "");
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };

  if (f.status === "cancelled") {
    const res = await fetch(`${cal}/${id}`, { method: "DELETE", headers });
    // 404/410: it was never written or is already gone. Either way, done.
    if (res.ok || res.status === 404 || res.status === 410) return { ok: true };
    return fallo(res);
  }

  const cuerpo = JSON.stringify(evento(f));
  // Update first: most writes are changes to an existing event.
  let res = await fetch(`${cal}/${id}`, { method: "PUT", headers, body: cuerpo });
  if (res.status === 404) {
    res = await fetch(cal, { method: "POST", headers, body: cuerpo });
    // 409: another run created it in between; the update next time wins.
    if (res.status === 409) res = await fetch(`${cal}/${id}`, { method: "PUT", headers, body: cuerpo });
  }
  return res.ok ? { ok: true } : fallo(res);
}

async function fallo(res: Response): Promise<Resultado> {
  const texto = (await res.text().catch(() => "")).slice(0, 200);
  // The calendar was deleted by hand in Google, or the access is gone.
  if (res.status === 401 || res.status === 403) {
    return { ok: false, error: `Google rechazó el acceso (${res.status}).`, desconectar: res.status === 401 };
  }
  if (res.status === 404) {
    return { ok: false, error: "El calendario «Dlay · Turnos» ya no existe en Google.", desconectar: true };
  }
  return { ok: false, error: `Google respondió ${res.status}: ${texto}` };
}

/** Drains up to `limite` queued appointments. Returns how many were written. */
export async function sincronizarGoogle(supabase: Rpc, limite = 20) {
  const clave = env("GOOGLE_TOKEN_KEY");
  if (!clave || !env("GOOGLE_CLIENT_ID") || !env("GOOGLE_CLIENT_SECRET")) {
    return { google: 0 };
  }

  const { data, error } = await supabase.rpc("rpc_google_tomar", { p_limit: limite });
  const filas = (data ?? []) as Fila[];
  if (error || filas.length === 0) return { google: 0, error: error?.message };

  // One access token per business per run.
  const tokens = new Map<string, Promise<{ token?: string; revocado?: boolean; error?: string }>>();
  let escritos = 0;

  for (const f of filas) {
    let r: Resultado;
    try {
      let pedido = tokens.get(f.tenant_id);
      if (!pedido) {
        pedido = descifrar(f.refresh_token, clave).then(tokenDeAcceso);
        tokens.set(f.tenant_id, pedido);
      }
      const acceso = await pedido;
      r = acceso.token
        ? await escribir(f, acceso.token)
        : { ok: false, error: acceso.error ?? "Sin acceso.", desconectar: acceso.revocado };
    } catch (e) {
      r = { ok: false, error: e instanceof Error ? e.message : String(e) };
    }

    if (r.ok) escritos++;
    await supabase.rpc("rpc_google_resultado", {
      p_appointment: f.appointment_id,
      p_ok: r.ok,
      p_error: r.ok ? null : r.error,
      p_desconectar: r.ok ? false : Boolean(r.desconectar),
    });
  }

  return { google: escritos };
}
