/**
 * La suscripción: dónde está parada una cuenta y cómo decirlo.
 *
 * El estado lo calcula la base (`app.estado_suscripcion`); acá sólo se le da
 * forma. Calcularlo de nuevo en el navegador sería tener dos relojes que
 * tarde o temprano no coinciden.
 */

export type EstadoSuscripcion =
  | "acuerdo"
  | "prueba"
  | "activa"
  | "a_pagar"
  | "suspendida";

export type PagoSuscripcion = {
  fecha: string;
  pagado_cents: number;
  cubre_hasta: string;
  origen: "manual" | "mercadopago";
};

/** The account's latest payment, as the platform panel sees it. */
export type UltimoPago = {
  id: string;
  fecha: string;
  pagado_cents: number;
  origen: "manual" | "mercadopago";
  nota: string | null;
  cubre_desde: string;
  cubre_hasta: string;
};

/** How many days back a Mercado Pago payment makes a manual one look like a duplicate. */
export const DIAS_PAGO_RECIENTE = 7;

/** True when the latest payment came in by Mercado Pago in the last few days. */
export function mpReciente(p: UltimoPago | null | undefined, ahora = Date.now()): boolean {
  if (!p || p.origen !== "mercadopago") return false;
  return ahora - new Date(p.fecha).getTime() < DIAS_PAGO_RECIENTE * 86_400_000;
}

export type Suscripcion = {
  plan: "suscripcion" | "acuerdo";
  estado: EstadoSuscripcion;
  prueba_hasta?: string;
  pagado_hasta?: string;
  gracia_hasta?: string;
  abono_cents?: number;
  link?: string | null;
  pagos?: PagoSuscripcion[];
};

/** Días enteros que faltan, redondeando para arriba: "te queda 1 día" hasta el final. */
export function diasHasta(iso: string | undefined): number {
  if (!iso) return 0;
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

const FECHA = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  timeZone: "America/Argentina/Cordoba",
});

/** "2026-11-02T…" → "2 de noviembre" */
export function formatFecha(iso: string | undefined): string {
  return iso ? FECHA.format(new Date(iso)) : "";
}
