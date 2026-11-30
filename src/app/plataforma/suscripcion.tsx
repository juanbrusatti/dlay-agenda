"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import {
  deshacerPagoSuscripcion,
  registrarPagoSuscripcion,
  type PlataformaState,
} from "@/lib/actions/plataforma";
import { formatPrice } from "@/lib/money";
import {
  diasHasta,
  formatFecha,
  mpReciente,
  type Suscripcion,
  type UltimoPago,
} from "@/lib/suscripcion";
import { BorrarNegocio } from "./borrar-negocio";

const INICIAL: PlataformaState = { error: null };

const CHIP: Record<string, [string, string]> = {
  prueba: ["En prueba", "bg-accent-wash text-accent-text"],
  activa: ["Al día", "bg-ok-wash text-ok"],
  a_pagar: ["Vencido", "bg-warn-wash text-warn"],
  suspendida: ["Suspendida", "bg-warn text-on-accent"],
};

/**
 * Una cuenta en abono mensual, en el panel.
 *
 * El pago a mano es para lo que no pasa por Mercado Pago: una transferencia o
 * efectivo. Con cero se regala un mes, que es como se extiende una prueba sin
 * inventar otra herramienta.
 *
 * Los pagos de Mercado Pago se registran solos: si entró uno hace poco, el
 * formulario lo avisa y pide confirmar que el manual es otro pago.
 */
export function SuscripcionFila({
  s,
}: {
  s: Suscripcion & {
    tenant_id: string;
    nombre: string;
    ultimo_pago: UltimoPago | null;
  };
}) {
  const [estado, accion, pendiente] = useActionState(
    registrarPagoSuscripcion.bind(null, s.tenant_id),
    INICIAL,
  );
  const [chip, color] = CHIP[s.estado] ?? ["", ""];
  const pago = s.ultimo_pago;
  const hayMp = mpReciente(pago);

  const cuando =
    s.estado === "prueba"
      ? `Prueba hasta el ${formatFecha(s.prueba_hasta)} (${diasHasta(s.prueba_hasta)} días)`
      : s.estado === "activa"
        ? `Cubierta hasta el ${formatFecha(s.pagado_hasta)}`
        : s.estado === "a_pagar"
          ? `Venció el ${formatFecha(s.pagado_hasta)} · se suspende el ${formatFecha(s.gracia_hasta)}`
          : `Suspendida desde el ${formatFecha(s.gracia_hasta)}`;

  return (
    <Card>
      <CardBody className="grid gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[15.5px] font-semibold">{s.nombre}</p>
            <p className="text-[13px] text-muted">{cuando}</p>
            {pago && (
              <p className="text-[12.5px] text-faint">
                Último pago: {formatPrice(pago.pagado_cents)} el {formatFecha(pago.fecha)} ·{" "}
                {pago.origen === "mercadopago" ? "Mercado Pago" : pago.nota || "cargado a mano"}
              </p>
            )}
          </div>
          <span className={`rounded-pill px-2.5 py-1 text-[11.5px] font-semibold uppercase tracking-wider ${color}`}>
            {chip}
          </span>
        </div>

        {hayMp && pago && (
          <p className="rounded-[12px] bg-accent-wash px-3 py-2 text-[12.5px] text-accent-text">
            Ya entró un pago de {formatPrice(pago.pagado_cents)} por Mercado Pago el{" "}
            {formatFecha(pago.fecha)}. Esos se registran solos: cargá acá solo
            transferencias o efectivo.
          </p>
        )}

        <form action={accion} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="hay_mp_reciente" value={hayMp ? "1" : "0"} />
          <label className="grid gap-1 text-[12.5px] text-muted">
            Importe
            <input
              name="monto"
              inputMode="numeric"
              defaultValue={String((s.abono_cents ?? 0) / 100)}
              className="w-28 rounded-[12px] border-[1.5px] border-line bg-surface px-3 py-2 text-[14px] text-ink"
            />
          </label>
          <label className="grid min-w-0 flex-1 gap-1 text-[12.5px] text-muted">
            Nota
            <input
              name="nota"
              placeholder="Transferencia, efectivo, mes regalado…"
              className="rounded-[12px] border-[1.5px] border-line bg-surface px-3 py-2 text-[14px] text-ink"
            />
          </label>
          {hayMp && (
            <label className="flex basis-full items-center gap-2 text-[12.5px] text-muted">
              <input type="checkbox" name="es_otro" className="h-4 w-4 accent-[var(--accent)]" />
              Es otro pago, distinto del de Mercado Pago
            </label>
          )}
          <Button type="submit" size="sm" disabled={pendiente}>
            {pendiente ? "Registrando…" : "Registrar pago"}
          </Button>
        </form>

        {pago?.origen === "manual" && <DeshacerPago pago={pago} />}

        {estado.error && (
          <p role="alert" className="text-[12.5px] text-danger">{estado.error}</p>
        )}
        {estado.notice && (
          <p role="status" className="text-[12.5px] text-ok">{estado.notice}</p>
        )}
        <BorrarNegocio tenantId={s.tenant_id} nombre={s.nombre} />
      </CardBody>
    </Card>
  );
}

/**
 * Undo for the latest payment when it was loaded by hand by mistake. Two
 * taps: the first says what will happen, the second does it.
 */
function DeshacerPago({ pago }: { pago: UltimoPago }) {
  const [seguro, setSeguro] = useState(false);
  const [estado, accion, pendiente] = useActionState(
    deshacerPagoSuscripcion.bind(null, pago.id),
    INICIAL,
  );

  if (estado.notice) {
    return <p role="status" className="text-[12.5px] text-ok">{estado.notice}</p>;
  }

  return (
    <div className="grid gap-1.5">
      {!seguro ? (
        <button
          type="button"
          onClick={() => setSeguro(true)}
          className="justify-self-start text-[12.5px] font-medium text-muted underline underline-offset-2 hover:text-ink"
        >
          ¿Lo cargaste por error? Deshacer el último pago
        </button>
      ) : (
        <form action={accion} className="flex flex-wrap items-center gap-2 rounded-[12px] bg-warn-wash px-3 py-2">
          <span className="text-[12.5px] text-warn">
            Se borra el pago de {formatPrice(pago.pagado_cents)} del {formatFecha(pago.fecha)} y
            la cuenta vuelve a estar cubierta hasta el {formatFecha(pago.cubre_desde)}.
          </span>
          <Button type="submit" size="sm" variant="ghost" disabled={pendiente}>
            {pendiente ? "Deshaciendo…" : "Sí, deshacer"}
          </Button>
          <button
            type="button"
            onClick={() => setSeguro(false)}
            className="text-[12.5px] text-muted underline underline-offset-2"
          >
            Cancelar
          </button>
        </form>
      )}
      {estado.error && (
        <p role="alert" className="text-[12.5px] text-danger">{estado.error}</p>
      )}
    </div>
  );
}
