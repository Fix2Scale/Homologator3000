"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { reiniciarDemo } from "@/lib/datos/reiniciar-demo";

/** Vuelve el caso ficticio al punto de partida del demo. Solo se muestra a los usuarios autorizados. */
export function BotonReiniciarDemo() {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [mensaje, setMensaje] = useState<string | null>(null);

  const reiniciar = () => {
    if (!confirm("¿Reiniciar el demo? Se borra lo que se hizo con el caso de prueba y vuelve a quedar en revisión, con las propuestas de la IA sin decidir.")) return;
    setMensaje(null);
    iniciar(async () => {
      const r = await reiniciarDemo();
      if (!r.ok) { setMensaje(r.error); return; }
      setMensaje("Demo reiniciado.");
      router.push(`/solicitudes/${r.solicitudId}`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-1">
      <button onClick={reiniciar} disabled={pendiente}
        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[var(--regla)] text-[var(--tinta)] text-sm hover:bg-[var(--hoja-2)] disabled:opacity-50">
        <RotateCcw size={15} className={pendiente ? "animate-spin" : ""} /> {pendiente ? "Reiniciando…" : "Reiniciar demo"}
      </button>
      {mensaje && <div role="status" className="text-xs text-[var(--tinta-2)]">{mensaje}</div>}
    </div>
  );
}
