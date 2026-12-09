import "server-only";

import { serverEnv } from "@/lib/env";

/**
 * Talking to Google for the Calendar connection: the sign-in link, the code
 * exchange, and creating or removing the «Dlay · Turnos» calendar.
 *
 * Writing each appointment's event is not here: the Supabase dispatcher does
 * it (supabase/functions/_shared/google.ts), from the queue in the database.
 */

/**
 * Only the calendars this app creates: it can't read or touch anything else
 * in the person's Google Calendar. Plus «openid email», to show which account
 * is connected.
 */
export const SCOPES = [
  "https://www.googleapis.com/auth/calendar.app.created",
  "openid",
  "email",
];

export const NOMBRE_CALENDARIO = "Dlay · Turnos";

/** The cookie that ties Google's answer to the person who asked. */
export const COOKIE_ESTADO = "dlay_google_estado";

/** Where Google sends the person back. Has to be registered in Google Cloud. */
export function redirectUri(): string {
  return `${serverEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/configuracion/google-calendar/callback`;
}

/** Whether the Google Cloud client and the encryption key are configured. */
export function googleDisponible(): boolean {
  const env = serverEnv();
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_TOKEN_KEY);
}

export function urlDeAutorizacion(state: string): string {
  const env = serverEnv();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", env.GOOGLE_CLIENT_ID!);
  url.searchParams.set("redirect_uri", redirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", SCOPES.join(" "));
  // A refresh token, so events keep being written while nobody is logged in.
  url.searchParams.set("access_type", "offline");
  // Always ask, so Google always hands a refresh token (even on a reconnect).
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("state", state);
  return url.toString();
}

type Tokens = { access_token: string; refresh_token?: string; id_token?: string; scope?: string };

export async function canjearCodigo(code: string): Promise<Tokens> {
  const env = serverEnv();
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri(),
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) throw new Error(`Google no aceptó el código (${res.status}).`);
  return (await res.json()) as Tokens;
}

export async function tokenDeAcceso(refreshToken: string): Promise<string | null> {
  const env = serverEnv();
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) return null;
  return ((await res.json()) as { access_token: string }).access_token;
}

/**
 * The email in the id_token. It comes straight from Google's token endpoint
 * over TLS, in the same answer as the tokens, so its signature isn't checked.
 */
export function emailDelIdToken(idToken: string | undefined): string | null {
  if (!idToken) return null;
  try {
    const payload = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString("utf8"));
    return typeof payload.email === "string" ? payload.email : null;
  } catch {
    return null;
  }
}

export async function crearCalendario(accessToken: string, zonaHoraria: string): Promise<string> {
  const res = await fetch("https://www.googleapis.com/calendar/v3/calendars", {
    method: "POST",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
    body: JSON.stringify({
      summary: NOMBRE_CALENDARIO,
      description: "Los turnos de tu agenda de Dlay. Se actualiza solo: los cambios se hacen en Dlay.",
      timeZone: zonaHoraria,
    }),
  });
  if (!res.ok) throw new Error(`Google no dejó crear el calendario (${res.status}).`);
  return ((await res.json()) as { id: string }).id;
}

/** Best effort: removing the calendar and revoking the access on disconnect. */
export async function borrarCalendarioYRevocar(refreshToken: string, calendarId: string | null) {
  const access = await tokenDeAcceso(refreshToken).catch(() => null);
  if (access && calendarId) {
    await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${access}` },
    }).catch(() => {});
  }
  await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(refreshToken)}`, {
    method: "POST",
  }).catch(() => {});
}
