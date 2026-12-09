"use server";

import { revalidatePath } from "next/cache";
import { atLeast, getCurrentTenant } from "@/lib/auth/tenant";
import { serverEnv } from "@/lib/env";
import { borrarCalendarioYRevocar } from "@/lib/google/calendar";
import { descifrar } from "@/lib/google/cripto";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Disconnects Google Calendar: removes the «Dlay · Turnos» calendar from the
 * person's Google (only that one: the app can't touch any other), revokes the
 * access, and forgets the token. Owner or admin only.
 */
export async function desconectarGoogle(): Promise<{ error: string | null }> {
  const membership = await getCurrentTenant();
  if (!membership || !atLeast(membership.role, "admin")) {
    return { error: "Esto lo puede hacer quien administra el negocio." };
  }

  const admin = createAdminClient();
  const { data: fila } = await admin
    .from("google_calendar")
    .select("refresh_token, calendar_id")
    .eq("tenant_id", membership.tenantId)
    .maybeSingle();

  if (fila) {
    const clave = serverEnv().GOOGLE_TOKEN_KEY;
    if (clave) {
      const token = await descifrar(fila.refresh_token, clave).catch(() => null);
      if (token) await borrarCalendarioYRevocar(token, fila.calendar_id);
    }
    await admin.from("google_calendar_sync").delete().eq("tenant_id", membership.tenantId);
    const { error } = await admin.from("google_calendar").delete().eq("tenant_id", membership.tenantId);
    if (error) return { error: "No se pudo desconectar. Probá de nuevo." };
  }

  revalidatePath("/configuracion/google-calendar");
  revalidatePath("/configuracion");
  return { error: null };
}
