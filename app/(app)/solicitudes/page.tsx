import { Encabezado, Hoja, Boton, Estado, Vacio } from "@/components/ui";
import { listarSolicitudes } from "@/lib/datos/consultas";
import { Plus, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Solicitudes() {
  const solicitudes = await listarSolicitudes();
  return (
    <>
      <Encabezado titulo="Solicitudes" sub="Cada solicitud es un aspirante que pide reconocer estudios previos. Ábrela para subir documentos, analizar y decidir." accion={<Boton href="/solicitudes/nueva" tam="lg"><Plus size={18} /> Nueva homologación</Boton>} />
      <Hoja relleno={false}>
        {solicitudes.length === 0 ? <Vacio titulo="Todavía no hay solicitudes" texto="Crea la primera con el botón de arriba. Solo necesitas el nombre del aspirante y el programa al que aspira." /> : (
          <ul>
            {solicitudes.map((s) => (
              <li key={s.id}>
                <a href={`/solicitudes/${s.id}`} className="flex flex-col sm:flex-row sm:items-center gap-3 px-6 py-4 border-t border-[var(--regla)] first:border-t-0 hover:bg-[var(--hoja-2)]">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{s.aspirante} <span className="text-[var(--tinta-3)] mono text-sm ml-1">{s.documento}</span></div>
                    <div className="text-sm text-[var(--tinta-2)]">{s.tipo === "programa" ? "Programa completo" : s.tipo === "transferencia" ? "Traslado sin título" : "Una asignatura"} · {s.programa_origen} · {s.institucion_origen.split(" — ")[0]}</div>
                  </div>
                  <div className="text-xs text-[var(--tinta-3)] mono">{s.creada}</div>
                  <Estado e={s.estado} />
                  <ArrowRight size={18} className="text-[var(--tinta-3)] hidden sm:block" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </Hoja>
    </>
  );
}
