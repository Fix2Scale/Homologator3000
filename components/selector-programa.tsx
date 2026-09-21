"use client";
import { useRouter } from "next/navigation";
import { usePrograma } from "@/lib/programas-store";
import { ChevronsUpDown, Plus } from "lucide-react";

export function SelectorPrograma() {
  const { programas, activo, elegir } = usePrograma();
  const router = useRouter();
  return (
    <div className="px-3 pt-4">
      <label className="block text-[11px] uppercase tracking-wide text-[var(--tinta-3)] px-2 mb-1">Programa</label>
      <div className="relative">
        <select value={activo.id} aria-label="Programa activo"
          onChange={(e) => { if (e.target.value === "__nuevo") { router.push("/programas/nuevo"); return; } elegir(e.target.value); }}
          className="w-full appearance-none rounded-lg border border-[var(--regla)] bg-[var(--hoja)] pl-3 pr-9 py-2.5 text-sm font-medium hover:border-[var(--acta)] cursor-pointer">
          {programas.map((p) => <option key={p.id} value={p.id}>{p.nombre}{p.conDatos ? "" : " · nuevo"}</option>)}
          <option disabled>──────────</option>
          <option value="__nuevo">＋ Agregar programa…</option>
        </select>
        <ChevronsUpDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--tinta-3)] pointer-events-none" />
      </div>
      {programas.length === 1 && (
        <button onClick={() => router.push("/programas/nuevo")} className="mt-2 w-full inline-flex items-center gap-2 px-2 py-1.5 rounded-md text-xs text-[var(--acta)] hover:bg-[var(--acta-2)]"><Plus size={14} /> Agregar otro programa</button>
      )}
    </div>
  );
}
