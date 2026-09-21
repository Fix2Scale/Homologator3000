import { notFound } from "next/navigation";
import { Titulo, Tarjeta, Veredicto, Cobertura, Boton, Metrica } from "@/components/ui";
import { solicitudesDemo, equivalenciasDemo, reglasDemo, resumenDemo } from "@/lib/demo";
import { FileSpreadsheet, FileDown, Check, X } from "lucide-react";

export default async function Homologacion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = solicitudesDemo.find((x) => x.id === id);
  if (!s) notFound();
  const umbrales = { automatico: reglasDemo.umbral_automatico, revision: reglasDemo.umbral_revision };
  const eqs = s.id === "sol-001" ? equivalenciasDemo : [];
  return (
    <>
      <Titulo sub={`${s.institucion_origen} · ${s.programa_origen} → ${s.programa_destino}`}
        accion={<div className="flex gap-2"><Boton variante="secundario"><FileSpreadsheet size={16} /> Exportar FO-GAP-01</Boton><Boton variante="secundario"><FileDown size={16} /> Acta PDF</Boton></div>}>
        Homologación · {s.aspirante}
      </Titulo>
      {eqs.length === 0 ? (
        <Tarjeta className="p-8 text-center text-sm text-[var(--texto-suave)]">Análisis en curso. Las propuestas aparecerán aquí cuando termine la extracción de documentos.</Tarjeta>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Metrica etiqueta="Créditos del programa" valor={resumenDemo.creditos_programa} />
            <Metrica etiqueta="Créditos homologados" valor={resumenDemo.creditos_homologados} detalle={`${resumenDemo.porcentaje}% del programa`} />
            <Metrica etiqueta="Créditos por cursar" valor={resumenDemo.creditos_por_cursar} />
            <Metrica etiqueta="Umbrales" valor={`${umbrales.automatico} / ${umbrales.revision}`} detalle="automático / revisión (reglas del programa)" />
          </div>
          <Tarjeta>
            <div className="grid grid-cols-12 px-5 py-3 text-xs uppercase tracking-wide text-[var(--texto-suave)] border-b border-[var(--borde)]">
              <div className="col-span-4">Origen (aspirante)</div><div className="col-span-3">Destino (plan de estudios)</div><div className="col-span-2">Cobertura</div><div className="col-span-1">IA</div><div className="col-span-2 text-right">Decisión</div>
            </div>
            {eqs.map((e) => (
              <details key={e.id} className="group border-t border-[var(--borde)]">
                <summary className="grid grid-cols-12 items-center px-5 py-3 text-sm cursor-pointer hover:bg-[var(--fondo)] list-none">
                  <div className="col-span-4 pr-3">
                    {e.origen.map((o) => <div key={o.nombre} className="leading-snug"><span className="font-medium">{o.nombre}</span> <span className="text-[var(--texto-suave)] text-xs whitespace-nowrap">· {o.creditos_equiv} · nota {o.nota}</span></div>)}
                  </div>
                  <div className="col-span-3 pr-3">
                    {e.destino.map((d) => <div key={d.codigo}><span className="text-[var(--texto-suave)] tabular-nums">{d.codigo}</span> {d.nombre} <span className="text-xs text-[var(--texto-suave)]">· {d.creditos} cr. · sem {d.semestre}</span></div>)}
                  </div>
                  <div className="col-span-2 pr-3"><Cobertura valor={e.cobertura} umbrales={umbrales} /></div>
                  <div className="col-span-1"><Veredicto v={e.veredicto_ia} /></div>
                  <div className="col-span-2 flex justify-end items-center gap-2">
                    {e.veredicto_humano ? <><Veredicto v={e.veredicto_humano} />{e.nota_asignada && <span className="text-xs tabular-nums text-[var(--texto-suave)]">nota {e.nota_asignada}</span>}</>
                      : <><button className="h-7 w-7 grid place-items-center rounded-md border border-[var(--borde)] hover:bg-[var(--ok-suave)]" title="Aprobar"><Check size={14} /></button><button className="h-7 w-7 grid place-items-center rounded-md border border-[var(--borde)] hover:bg-[var(--error-suave)]" title="Rechazar"><X size={14} /></button></>}
                  </div>
                </summary>
                <div className="px-5 pb-4 pt-1 text-sm bg-[var(--fondo)] border-t border-dashed border-[var(--borde)]">
                  <div className="text-xs uppercase tracking-wide text-[var(--texto-suave)] mb-1">Justificación de la IA · confianza {(e.confianza * 100).toFixed(0)}%</div>
                  <p>{e.justificacion}</p>
                </div>
              </details>
            ))}
          </Tarjeta>
          <p className="text-xs text-[var(--texto-suave)] mt-4">Observaciones del acta: se revisaron los resultados de aprendizaje de cada competencia contra los syllabus; se consideran asignaturas desde {reglasDemo.semestre_minimo}.º semestre; equivalencia de calificación {reglasDemo.escala_notas.SENA["A (Aprobado)"]} según regla del programa.</p>
        </>
      )}
    </>
  );
}
