import "server-only";

import { createClient } from "@/lib/supabase/server";

export type EstadoGoogle = {
  email: string | null;
  estado: "active" | "error";
  error: string | null;
  desde: string;
  pendientes: number;
} | null;

/** The connection as the settings screen shows it. Null when not connected. */
export async function getGoogleCalendar(tenantId: string): Promise<EstadoGoogle> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("google_calendar_estado", { p_tenant: tenantId });
  return (data as EstadoGoogle) ?? null;
}

