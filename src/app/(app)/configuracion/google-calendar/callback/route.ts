import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { atLeast, getCurrentTenant } from "@/lib/auth/tenant";
import { serverEnv } from "@/lib/env";
import {
  canjearCodigo,
  COOKIE_ESTADO,
  crearCalendario,
  emailDelIdToken,
  googleDisponible,
  SCOPES,
} from "@/lib/google/calendar";
import { cifrar } from "@/lib/google/cripto";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const VOLVER = "/configuracion/google-calendar";

/**
 * Google sends the person back here after they accept. Checks it's the same
 * person and business that asked, creates the «Dlay · Turnos» calendar,
 * stores the encrypted refresh token and queues the upcoming appointments.
 */
export async function GET(request: NextRequest) {
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  const guardado = jar.get(COOKIE_ESTADO)?.value ?? "";
  jar.delete({ name: COOKIE_ESTADO, path: VOLVER });

  // They pressed «Cancel» on Google's screen.
  if (params.get("error")) redirect(`${VOLVER}?error=cancelado`);

  const [estado, tenantId] = guardado.split(".");
  const membership = await getCurrentTenant();
  if (
    !estado ||
    estado !== params.get("state") ||
    !membership ||
    membership.tenantId !== tenantId ||
    !atLeast(membership.role, "admin") ||
    !googleDisponible()
  ) {
    redirect(`${VOLVER}?error=vencido`);
  }

  let destino = `${VOLVER}?conectado=1`;
  try {
    const tokens = await canjearCodigo(params.get("code") ?? "");
    const otorgados = (tokens.scope ?? "").split(" ");
    if (!tokens.refresh_token || !otorgados.includes(SCOPES[0])) {
      // They unticked the calendar permission on Google's screen.
      redirect(`${VOLVER}?error=permiso`);
    }

    const calendarId = await crearCalendario(tokens.access_token, membership.tenant.timezone);
    const {
      data: { user },
    } = await (await createClient()).auth.getUser();

    const { error } = await createAdminClient().rpc("rpc_google_conectar", {
      p_tenant: membership.tenantId,
      p_email: emailDelIdToken(tokens.id_token) ?? "",
      p_calendar_id: calendarId,
      p_refresh_token: await cifrar(tokens.refresh_token!, serverEnv().GOOGLE_TOKEN_KEY!),
      p_por: user?.id ?? "",
    });
    if (error) throw error;
  } catch (e) {
    // redirect() works by throwing: let it through.
    if (e && typeof e === "object" && "digest" in e) throw e;
    console.error("No se pudo conectar Google Calendar", e);
    destino = `${VOLVER}?error=google`;
  }
  redirect(destino);
}
