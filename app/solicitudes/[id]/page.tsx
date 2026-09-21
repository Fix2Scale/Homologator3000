import Link from "next/link";
import { notFound } from "next/navigation";
import { Titulo, Tarjeta, Estado, Boton } from "@/components/ui";
import { solicitudesDemo } from "@/lib/demo";
import { FileText, Play, ArrowRight } from "lucide-react";

const nombresTipo: Record<string, string> = { diploma: "Diploma", acta_grado: "Acta de grado", certificado_notas: "Certificado de calificaciones", contenido_programatico: "Contenido programático", plan_estudios: "Plan de estudios / diseño curricular", otro: "Otro" };

export default async function DetalleSolicitud({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = solicitudesDemo.find((x) => x.id === id);
  if (!s) notFound();
  return (
    <>
      <Titulo sub={<>{s.institucion_origen} · {s.programa_origen} <ArrowRight className="inline" size={14} /> {s.programa_destino}</>}
        accion={<div className="flex gap-2"><Boton variante="secundario"><Play size={16} /> Analizar con IA</Boton><Link href={`/homologacion/${s.id}`}><Boton>Ver homologación</Boton></Link></div>}>
        {s.aspirante} <span className="text-base font-normal text-[var(--texto-suave)] ml-2">{s.documento}</span>
      </Titulo>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Tarjeta className="lg:col-span-2">
          <div className="px-5 py-4 border-b border-[var(--borde)] font-medium">Documentos ({s.documentos.length})</div>
          <ul>
            {s.documentos.map((d) => (
              <li key={d.nombre} className="flex items-center gap-3 px-5 py-3 border-t border-[var(--borde)] first:border-t-0 text-sm">
                <FileText size={18} className="text-[var(--texto-suave)]" />
                <div className="flex-1 min-w-0"><div className="truncate">{d.nombre}</div><div className="text-xs text-[var(--texto-suave)]">{nombresTipo[d.tipo]}</div></div>
                <Estado e={d.estado} />
              </li>
            ))}
          </ul>
          <div className="px-5 py-4 border-t border-dashed border-[var(--borde)] text-sm text-[var(--texto-suave)]">Arrastra aquí PDF, DOCX o imágenes. Los escaneados pasan por OCR.</div>
        </Tarjeta>
        <Tarjeta className="p-5 text-sm space-y-3">
          <div><div className="text-xs text-[var(--texto-suave)]">Estado</div><Estado e={s.estado} /></div>
          <div><div className="text-xs text-[var(--texto-suave)]">Tipo de homologación</div><div className="capitalize">{s.tipo}</div></div>
          <div><div className="text-xs text-[var(--texto-suave)]">Institución de origen (SNIES)</div><div>{s.institucion_origen}</div></div>
          <div><div className="text-xs text-[var(--texto-suave)]">Creada</div><div>{s.creada}</div></div>
        </Tarjeta>
      </div>
    </>
  );
}
