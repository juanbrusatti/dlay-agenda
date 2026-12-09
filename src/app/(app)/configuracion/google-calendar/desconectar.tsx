"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { desconectarGoogle } from "@/lib/actions/google-calendar";

/** Two steps: the first says what happens, the second does it. */
export function DesconectarGoogle() {
  const router = useRouter();
  const [seguro, setSeguro] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  if (!seguro) {
    return (
      <Button variant="outline" className="justify-self-start" onClick={() => setSeguro(true)}>
        Desconectar
      </Button>
    );
  }

  return (
    <div className="grid gap-2 rounded-[14px] bg-warn-wash px-3.5 py-3">
      <p className="text-[13.5px] text-warn">
        Se borra el calendario «Dlay · Turnos» de tu Google y los turnos dejan
        de pasarse. Tus otros calendarios no se tocan, y en Dlay no cambia nada.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="danger"
          size="sm"
          disabled={pendiente}
          onClick={() =>
            empezar(async () => {
              const r = await desconectarGoogle();
              if (r.error) setError(r.error);
              else {
                setSeguro(false);
                router.refresh();
              }
            })
          }
        >
          {pendiente ? "Desconectando…" : "Sí, desconectar"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setSeguro(false)}>
          Mejor no
        </Button>
      </div>
      {error && <p className="text-[13px] text-danger">{error}</p>}
    </div>
  );
}
