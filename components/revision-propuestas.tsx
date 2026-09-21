"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Anillo, Boton, SelloDecision, Hoja, type Sello } from "@/components/ui";
import { MapaPlan } from "@/components/mapa-plan";
import type { EquivalenciaDemo, AsignaturaDemo } from "@/lib/demo";
import { Check, X, FileSpreadsheet, RotateCcw, ArrowRight } from "lucide-react";

type Props = { equivalencias: EquivalenciaDemo[]; asignaturas: AsignaturaDemo[]; umbrales: { automatico: number; revision: number }; creditosPrograma: number; excluidas: string[]; notaEquivalente: number };

function frase(e: EquivalenciaDemo, u: Props["umbrales"]) {
  const d = e.destino.map((x) => x.nombre).join(" y ");
  if (e.cobertura >= u.automatico) return `Cubre el ${e.cobertura}% de lo que exige ${d}. La IA propone homologar.`;
  if (e.cobertura >= u.revision) return `Cubre el ${e.cobertura}% de ${d}. Es una zona gris: la decisión es tuya.`;
  return `Solo cubre el ${e.cobertura}% de ${d}. La IA propone no homologar.`;
}

export function RevisionPropuestas({ equivalencias, asignaturas, umbrales, creditosPrograma, excluidas, notaEquivalente }: Props) {
  const [decisiones, setDecisiones] = useState<Record<string, Sello | undefined>>(() => Object.fromEntries(equivalencias.map((e) => [e.id, e.veredicto_humano])));
  const decidir = (id: string, v?: Sello) => setDecisiones((d) => ({ ...d, [id]: v }));

  const { pendientes, homologadas, creditos } = useMemo(() => {
    const homologadas = equivalencias.filter((e) => decisiones[e.id] === "homologa");
    return { pendientes: equivalencias.filter((e) => !decisiones[e.id]).length, homologadas, creditos: homologadas.reduce((n, e) => n + e.destino.reduce((m, d) => m + d.creditos, 0), 0) };
  }, [decisiones, equivalencias]);
  const codigosHomologados = new Set(homologadas.flatMap((e) => e.destino.map((d) => d.codigo)));
  const codigosPendientes = new Set(equivalencias.filter((e) => !decisiones[e.id]).flatMap((e) => e.destino.map((d) => d.codigo)));
  const codigosRechazados = new Set(equivalencias.filter((e) => decisiones[e.id] === "no_homologa").flatMap((e) => e.destino.map((d) => d.codigo)));
  const orden = [...equivalencias].sort((a, b) => Number(Boolean(decisiones[a.id])) - Number(Boolean(decisiones[b.id])));

  return (
    <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
      {/* En móvil el resumen y el botón del acta van primero */}
      <ol className="space-y-4 order-2 lg:order-1">
        {orden.map((e, i) => {
          const dec = decisiones[e.id];
          return (
            <li key={e.id} className={`bg-[var(--hoja)] border rounded-[var(--radio)] transition-colors ${dec ? "border-[var(--regla)] opacity-90" : "border-[var(--acta)] shadow-[0_0_0_4px_var(--acta-2)]"}`} style={{ animationDelay: `${i * 40}ms` }}>
              <div className="p-5 md:p-6">
                <div className="flex items-start gap-5">
                  <Anillo valor={e.cobertura} umbrales={umbrales} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] leading-snug">{frase(e, umbrales)}</p>
                    <div className="grid sm:grid-cols-2 gap-4 mt-4">
                      <div className="rounded-lg bg-[var(--hoja-2)] p-3">
                        <div className="text-[11px] uppercase tracking-wide text-[var(--tinta-3)] mb-1">Lo que trae el aspirante</div>
                        {e.origen.map((o) => <div key={o.nombre} className="text-sm leading-snug mb-1"><span className="font-medium">{o.nombre}</span><div className="mono text-xs text-[var(--tinta-2)]">{o.horas} h · nota {o.nota}</div></div>)}
                      </div>
                      <div className="rounded-lg border border-[var(--regla)] p-3">
                        <div className="text-[11px] uppercase tracking-wide text-[var(--tinta-3)] mb-1">Asignatura del plan</div>
                        {e.destino.map((d) => <div key={d.codigo} className="text-sm leading-snug mb-1"><span className="font-medium">{d.nombre}</span><div className="mono text-xs text-[var(--tinta-2)]">{d.codigo} · {d.creditos} créditos · {d.semestre}º semestre</div></div>)}
                      </div>
                    </div>
                    <details className="mt-3 text-sm"><summary className="cursor-pointer text-[var(--acta)] hover:underline">¿Por qué dice eso la IA?</summary><p className="mt-2 text-[var(--tinta-2)] leading-relaxed">{e.justificacion} <span className="mono text-xs">Confianza {(e.confianza * 100).toFixed(0)}%.</span></p></details>
                  </div>
                </div>
              </div>
              <div className="px-5 md:px-6 py-3 border-t border-[var(--regla)] flex flex-wrap items-center gap-3 bg-[var(--hoja-2)]/50 rounded-b-[var(--radio)]">
                {dec ? (
                  <>
                    <span className="text-sm text-[var(--tinta-2)]">Tu decisión:</span><SelloDecision v={dec} grande />
                    {dec === "homologa" && <span className="mono text-sm text-[var(--tinta-2)]">nota {notaEquivalente}</span>}
                    <button onClick={() => decidir(e.id, undefined)} className="ml-auto text-sm text-[var(--acta)] inline-flex items-center gap-1 hover:underline"><RotateCcw size={14} /> Cambiar</button>
                  </>
                ) : (
                  <>
                    <Boton variante="ok" onClick={() => decidir(e.id, "homologa")}><Check size={18} /> Homologar</Boton>
                    <Boton variante="no" onClick={() => decidir(e.id, "no_homologa")}><X size={18} /> No homologar</Boton>
                    <span className="text-sm text-[var(--tinta-3)] ml-auto">Puedes cambiarlo antes de generar el acta.</span>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <aside className="order-1 lg:order-2 lg:sticky lg:top-6 space-y-4">
        <Hoja>
          <div className="text-sm text-[var(--tinta-2)]">Avance</div>
          <div className="display text-3xl font-semibold mt-1">{equivalencias.length - pendientes} <span className="text-lg text-[var(--tinta-3)] font-normal">de {equivalencias.length} decididas</span></div>
          <div className="h-2 rounded-full bg-[var(--hoja-2)] mt-3 overflow-hidden"><div className="h-full bg-[var(--acta)] transition-all" style={{ width: `${((equivalencias.length - pendientes) / equivalencias.length) * 100}%` }} /></div>
          <dl className="grid grid-cols-2 gap-3 mt-5 text-sm">
            <div><dt className="text-[var(--tinta-3)]">Créditos homologados</dt><dd className="display text-2xl font-semibold">{creditos}</dd></div>
            <div><dt className="text-[var(--tinta-3)]">Del programa</dt><dd className="display text-2xl font-semibold">{((creditos / creditosPrograma) * 100).toFixed(1)}%</dd></div>
          </dl>
          <div className="mt-5 space-y-2">
            <Boton tam="lg" className="w-full" disabled={pendientes > 0}><FileSpreadsheet size={18} /> Generar acta FO-GAP-01</Boton>
            {pendientes > 0 && <p className="text-xs text-center text-[var(--tinta-3)]">Decide {pendientes === 1 ? "la propuesta que falta" : `las ${pendientes} propuestas que faltan`} para generar el acta.</p>}
          </div>
        </Hoja>
        <Hoja>
          <div className="text-sm font-medium mb-3">Así queda el plan</div>
          <MapaPlan compacto asignaturas={asignaturas} leyenda={["homologada", "revisar", "rechazada", "excluida"]}
            colorDe={(a) => codigosHomologados.has(a.codigo) ? "homologada" : codigosPendientes.has(a.codigo) ? "revisar" : codigosRechazados.has(a.codigo) ? "rechazada" : excluidas.includes(a.codigo) ? "excluida" : "sin_syllabus"} />
        </Hoja>
        <Link href="/reglas" className="block text-sm text-[var(--acta)] hover:underline">Umbrales: homologar desde {umbrales.automatico}%, revisar desde {umbrales.revision}% <ArrowRight className="inline" size={14} /></Link>
      </aside>
    </div>
  );
}
