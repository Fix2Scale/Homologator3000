"use client";
import { useState, useTransition } from "react";
import { Boton } from "@/components/ui";
import { responder } from "./acciones";

type Linea = { id: string; nombre: string; decision: string };

export function FormularioRespuesta({ token, lineas }: { token: string; lineas: Linea[] }) {
  const [modo, setModo] = useState<"elegir" | "apelar">("elegir");
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();
  const enviar = (entrada: Parameters<typeof responder>[1]) => iniciar(async () => {
    const r = await responder(token, entrada);
    setError(r.ok ? null : r.error);
  });

  if (modo === "elegir") return (
    <div className="flex flex-wrap gap-3 items-center">
      <Boton tam="lg" disabled={enviando} onClick={() => { if (confirm("¿Aceptas este resultado? Después no podrás apelarlo.")) enviar({ tipo: "acepta" }); }}>Acepto el resultado</Boton>
      <Boton tam="lg" variante="secundario" onClick={() => setModo("apelar")}>Quiero apelar</Boton>
      {error && <p className="w-full text-sm text-[var(--sello-no)]">{error}</p>}
    </div>
  );

  const unicas = Array.from(new Map(lineas.map((l) => [l.id, l])).values());
  return (
    <div className="bg-[var(--hoja)] border border-[var(--regla)] rounded-[var(--radio)] p-6 space-y-4">
      <h2 className="text-lg font-semibold">¿Qué materias quieres que revisen?</h2>
      <ul className="space-y-2 text-sm">
        {unicas.map((l) => (
          <li key={l.id}><label className="flex gap-3 items-start cursor-pointer">
            <input type="checkbox" className="mt-1" checked={elegidas.includes(l.id)} onChange={(e) => setElegidas((x) => e.target.checked ? [...x, l.id] : x.filter((y) => y !== l.id))} />
            <span>{l.nombre} <span className="text-[var(--tinta-3)]">· {l.decision === "homologa" ? "homologada" : "no homologada"}</span></span>
          </label></li>
        ))}
      </ul>
      <label className="block text-sm"><span className="font-medium">Motivo</span>
        <textarea className="mt-1 w-full rounded-lg border border-[var(--regla)] px-3 py-2" rows={4} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Explica por qué crees que debe reconsiderarse, por ejemplo qué temas cursaste que no se tuvieron en cuenta." />
      </label>
      <div className="flex gap-3">
        <Boton disabled={enviando || elegidas.length === 0 || motivo.trim().length < 10} onClick={() => enviar({ tipo: "apela", motivo, equivalencias: elegidas })}>Enviar apelación</Boton>
        <Boton variante="fantasma" onClick={() => setModo("elegir")}>Volver</Boton>
      </div>
      {error && <p className="text-sm text-[var(--sello-no)]">{error}</p>}
    </div>
  );
}
