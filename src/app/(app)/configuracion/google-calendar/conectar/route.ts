import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { atLeast, getCurrentTenant } from "@/lib/auth/tenant";
import { COOKIE_ESTADO, googleDisponible, urlDeAutorizacion } from "@/lib/google/calendar";

/**
 * «Conectar con Google Calendar»: sends the owner or an admin to Google's
 * sign-in, with a one-time value that the callback checks on the way back.
 */
export async function GET() {
  const membership = await getCurrentTenant();
  if (!membership || !atLeast(membership.role, "admin")) {
    redirect("/configuracion");
  }
  if (!googleDisponible()) redirect("/configuracion/google-calendar?error=no-disponible");

  const estado = crypto.randomUUID();
  (await cookies()).set(COOKIE_ESTADO, `${estado}.${membership.tenantId}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/configuracion/google-calendar",
    maxAge: 10 * 60,
  });

  redirect(urlDeAutorizacion(estado));
}
