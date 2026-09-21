import Link from "next/link";
import { Titulo, Tarjeta, Metrica, Estado } from "@/components/ui";
import { solicitudesDemo, asignaturasDemo, resumenDemo, programaDemo } from "@/lib/demo";

export default function Tablero() {
  const conSyllabus = asignaturasDemo.filter((a) => a.syllabus === "cargado").length;
  return (
    <>
      <Titulo sub="Estado general del programa piloto y del flujo de homologaciones.">Tablero</Titulo>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Metrica etiqueta="Solicitudes activas" valor={solicitudesDemo.length} detalle="2 esperan revisión humana" />
        <Metrica etiqueta="Syllabus indexados" valor={`${conSyllabus}/${asignaturasDemo.length}`} detalle={`Plan ${programaDemo.plan.version} · ${programaDemo.nombre}`} />
        <Metrica etiqueta="Créditos homologados" valor={resumenDemo.creditos_homologados} detalle={`de ${resumenDemo.creditos_programa} (${resumenDemo.porcentaje}%) en el caso piloto`} />
        <Metrica etiqueta="Horas docente ahorradas" valor={`${resumenDemo.horas_docente_estimadas_manual - resumenDemo.horas_docente_estimadas_asistido} h`} detalle="por homologación de programa (estimado)" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Tarjeta className="lg:col-span-2">
          <div className="px-5 py-4 border-b border-[var(--borde)] flex justify-between items-center">
            <h2 className="font-medium">Solicitudes recientes</h2>
            <Link href="/solicitudes" className="text-sm text-[var(--marca)]">Ver todas</Link>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-[var(--texto-suave)]"><tr><th className="px-5 py-2">Aspirante</th><th className="py-2">Origen</th><th className="py-2">Tipo</th><th className="py-2">Estado</th></tr></thead>
            <tbody>
              {solicitudesDemo.map((s) => (
                <tr key={s.id} className="border-t border-[var(--borde)]">
                  <td className="px-5 py-3"><Link href={`/solicitudes/${s.id}`} className="font-medium hover:underline">{s.aspirante}</Link></td>
                  <td className="py-3 text-[var(--texto-suave)]">{s.institucion_origen.split(" — ")[0]}</td>
                  <td className="py-3 capitalize">{s.tipo}</td>
                  <td className="py-3"><Estado e={s.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>
        <Tarjeta className="p-5">
          <h2 className="font-medium mb-3">Cómo funciona</h2>
          <ol className="space-y-3 text-sm">
            {[
              ["Catálogo", "La universidad carga sus syllabus una sola vez. El sistema los normaliza e indexa."],
              ["Ingesta", "Llegan los documentos del aspirante en cualquier formato. La IA extrae y estructura."],
              ["Homologación", "Se comparan resultados de aprendizaje y contenidos. La IA propone, el director decide y firma."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="h-6 w-6 shrink-0 rounded-full bg-[var(--marca-suave)] text-[var(--marca)] grid place-items-center text-xs font-semibold">{i + 1}</span>
                <div><div className="font-medium">{t}</div><div className="text-[var(--texto-suave)]">{d}</div></div>
              </li>
            ))}
          </ol>
        </Tarjeta>
      </div>
    </>
  );
}
