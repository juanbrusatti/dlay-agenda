import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardTitle } from "@/components/ui/card";
import { getGoogleCalendar } from "@/lib/data/google-calendar";
import { atLeast, getCurrentTenant } from "@/lib/auth/tenant";
import { googleDisponible } from "@/lib/google/calendar";
import { Volver } from "../_components/volver";
import { DesconectarGoogle } from "./desconectar";

export const metadata: Metadata = { title: "Google Calendar" };

const ERRORES: Record<string, string> = {
  cancelado: "No se conectó: cancelaste en la pantalla de Google.",
  permiso:
    "No se conectó: en la pantalla de Google hay que dejar tildado el permiso del calendario.",
  vencido: "El enlace venció o se abrió con otra cuenta. Probá conectar de nuevo.",
  google: "Google no respondió bien. Probá de nuevo en un rato.",
  "no-disponible": "La conexión con Google Calendar todavía no está habilitada.",
};

function fecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * Ajustes → Google Calendar. Connecting creates a «Dlay · Turnos» calendar in
 * the business's Google account with every appointment, kept up to date.
 * One way: Dlay → Google.
 */
export default async function GoogleCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ conectado?: string; error?: string }>;
}) {
  const membership = await getCurrentTenant();
  if (!membership) return null;
  if (!atLeast(membership.role, "admin")) notFound();

  const params = await searchParams;
  const disponible = googleDisponible();
  const conexion = disponible ? await getGoogleCalendar(membership.tenantId) : null;
  const error = params.error ? ERRORES[params.error] : null;

  return (
    <main className="mx-auto grid max-w-2xl gap-5 px-4 py-8">
      <div>
        <Volver />
        <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-[-0.03em]">
          Google Calendar
        </h1>
        <p className="mt-1 max-w-prose text-[14.5px] text-muted">
          Tus turnos de Dlay, también en tu Google Calendar: en el celular y en
          la compu, al lado de tus otras cosas.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-[14px] bg-danger-wash px-3.5 py-2.5 text-[13.5px] text-danger">
          {error}
        </p>
      )}

      {conexion ? (
        <Card accent={conexion.estado === "active"}>
          <CardBody className="grid gap-3">
            <CardTitle>
              {conexion.estado === "active" ? "Conectado a Google Calendar" : "Google Calendar desconectado"}
            </CardTitle>
            {conexion.estado === "active" ? (
              <p className="text-[13.5px] leading-relaxed opacity-90">
                En tu Google tenés el calendario «Dlay · Turnos». Cada turno que
                cargás, movés o cancelás acá aparece allá solo, en uno o dos
                minutos. Los cambios se hacen siempre en Dlay: lo que toques
                en Google no vuelve para acá.
              </p>
            ) : (
              <p className="text-[13.5px] leading-relaxed">
                {conexion.error ?? "Google cortó el acceso."} Volvé a conectarlo
                para que los turnos sigan llegando.
              </p>
            )}
            {params.conectado && conexion.estado === "active" && (
              <p role="status" className="rounded-[12px] bg-white/15 px-3 py-2 text-[13px]">
                ¡Listo! Tus próximos turnos se están pasando a Google
                {conexion.pendientes > 0 ? ` (faltan ${conexion.pendientes})` : ""}.
              </p>
            )}
            <dl className="grid gap-1.5 border-t-[1.5px] border-white/25 pt-3 text-[14px]">
              {conexion.email && (
                <div className="flex justify-between gap-3">
                  <dt className="opacity-75">Cuenta</dt>
                  <dd className="truncate">{conexion.email}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="opacity-75">Conectado el</dt>
                <dd>{fecha(conexion.desde)}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              {conexion.estado !== "active" && (
                <Button asChild>
                  <a href="/configuracion/google-calendar/conectar">Conectar de nuevo</a>
                </Button>
              )}
            </div>
            <DesconectarGoogle />
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody className="grid gap-3">
            <CardTitle>Conectar con Google Calendar</CardTitle>
            <ul className="ml-4 text-[13.5px] leading-relaxed text-muted" style={{ listStyle: "disc" }}>
              <li>
                Se crea un calendario «Dlay · Turnos» en tu Google, con su color,
                que podés mostrar u ocultar cuando quieras.
              </li>
              <li>Cada turno aparece con la hora, el cliente y lo que se hace.</li>
              <li>Los turnos nuevos, movidos o cancelados se actualizan solos.</li>
              <li>
                Dlay solo puede tocar ese calendario: no ve ni cambia tus otros
                eventos.
              </li>
            </ul>
            {disponible ? (
              <Button asChild className="justify-self-start">
                <a href="/configuracion/google-calendar/conectar">Conectar con Google</a>
              </Button>
            ) : (
              <p className="text-[13px] text-faint">Muy pronto vas a poder conectarlo desde acá.</p>
            )}
          </CardBody>
        </Card>
      )}
    </main>
  );
}
