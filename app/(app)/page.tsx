import { Encabezado, Hoja, Boton, Estado, Vacio } from "@/components/ui";
import { InicioDemo } from "@/components/inicio-demo";
import { listarSolicitudes, modoDatos } from "@/lib/datos/consultas";
import { Plus, ArrowRight } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

const siguientePaso: Record<string, { texto: string; ruta: "solicitudes" | "homologacion" }> = {
  borrador: { texto: "Subir documentos", ruta: "solicitudes" },
  documentos_cargados: { texto: "Analizar con IA", ruta: "solicitudes" },
  analizando: { texto: "Ver avance", ruta: "solicitudes" },
  en_revision: { texto: "Decidir propuestas", ruta: "homologacion" },
  aprobada: { texto: "Enviar resultado", ruta: "homologacion" },
  resultado_enviado: { texto: "Ver resultado", ruta: "homologacion" },
  apelada: { texto: "Revisar apelación", ruta: "homologacion" },
  aceptada: { texto: "Exportar al ERP", ruta: "homologacion" },
};

export default async function Inicio() {
  if (modoDatos() === "demo") return <InicioDemo />;
  const solicitudes = await listarSolicitudes();
  const enCurso = solicitudes.filter((s) => !["cerrada", "rechazada"].includes(s.estado));
  const tuTurno = enCurso.filter((s) => ["en_revision", "aprobada", "apelada", "aceptada"].includes(s.estado)).length;
  return (
    <>
      <Encabezado titulo={tuTurno ? `${tuTurno === 1 ? "Hay una solicitud" : `Hay ${tuTurno} solicitudes`} esperando tu decisión.` : "Todo al día."} sub={`${enCurso.length} solicitudes en curso. Cada una te dice cuál es el siguiente paso.`} accion={<Boton href="/solicitudes/nueva" tam="lg"><Plus size={18} /> Nueva homologación</Boton>} />
      <Hoja relleno={false}>
        <div className="px-6 py-4 border-b border-[var(--regla)] flex items-baseline justify-between"><h2 className="text-lg font-semibold">Solicitudes en curso</h2><Link href="/solicitudes" className="text-sm text-[var(--acta)]">Ver todas</Link></div>
        {enCurso.length === 0 ? <Vacio titulo="No hay solicitudes en curso" texto="Crea una nueva cuando llegue un aspirante." /> : (
          <ul>
            {enCurso.map((s) => {
              const paso = siguientePaso[s.estado] ?? { texto: "Abrir", ruta: "solicitudes" as const };
              return (
                <li key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-6 py-4 border-t border-[var(--regla)] first:border-t-0">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{s.aspirante} <span className="text-[var(--tinta-3)] mono text-sm ml-1">{s.documento}</span></div>
                    <div className="text-sm text-[var(--tinta-2)] truncate">{s.programa_origen ? `${s.programa_origen} · ` : ""}{s.institucion_origen} → {s.programa_destino}</div>
                  </div>
                  <Estado e={s.estado} />
                  <Boton href={`/${paso.ruta}/${s.id}`} variante={paso.ruta === "homologacion" ? "primario" : "secundario"}>{paso.texto} <ArrowRight size={16} /></Boton>
                </li>
              );
            })}
          </ul>
        )}
      </Hoja>
    </>
  );
}
