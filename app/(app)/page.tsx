"use client";
import { Encabezado, Hoja, Boton, Estado } from "@/components/ui";
import { MapaPlan } from "@/components/mapa-plan";
import { solicitudesDemo, asignaturasDemo, equivalenciasDemo, resumenDemo } from "@/lib/demo";
import { usePrograma } from "@/lib/programas-store";
import { Vacio } from "@/components/ui";
import { Plus, ArrowRight, Upload } from "lucide-react";
import Link from "next/link";

const siguientePaso: Record<string, { texto: string; href: (id: string) => string }> = {
  borrador: { texto: "Subir documentos", href: (id) => `/solicitudes/${id}` },
  documentos_cargados: { texto: "Analizar con IA", href: (id) => `/solicitudes/${id}` },
  analizando: { texto: "Ver avance", href: (id) => `/solicitudes/${id}` },
  en_revision: { texto: "Decidir propuestas", href: (id) => `/homologacion/${id}` },
  aprobada: { texto: "Descargar acta", href: (id) => `/homologacion/${id}` },
};

export default function Inicio() {
  const { activo } = usePrograma();
  if (!activo.conDatos) return <InicioVacio nombre={activo.nombre} />;
  const pendientes = solicitudesDemo.filter((s) => !["aprobada", "cerrada", "rechazada"].includes(s.estado));
  const porDecidir = equivalenciasDemo.filter((e) => !e.veredicto_humano).length;
  const conSyllabus = asignaturasDemo.filter((a) => a.syllabus === "cargado").length;
  return (
    <>
      <Encabezado titulo="Hay trabajo esperando tu decisión." sub={`${pendientes.length} solicitudes en curso en ${activo.nombre}. Cada una te dice cuál es el siguiente paso.`} accion={<Boton href="/solicitudes/nueva" tam="lg"><Plus size={18} /> Nueva homologación</Boton>} />

      <Hoja relleno={false} className="mb-6">
        <div className="px-6 py-4 border-b border-[var(--regla)] flex items-baseline justify-between"><h2 className="text-lg font-semibold">Solicitudes en curso</h2><Link href="/solicitudes" className="text-sm text-[var(--acta)]">Ver todas</Link></div>
        <ul>
          {pendientes.map((s) => {
            const paso = siguientePaso[s.estado];
            return (
              <li key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-6 py-4 border-t border-[var(--regla)] first:border-t-0">
                <div className="flex-1 min-w-0">
                  <div className="font-medium">{s.aspirante} <span className="text-[var(--tinta-3)] mono text-sm ml-1">{s.documento}</span></div>
                  <div className="text-sm text-[var(--tinta-2)] truncate">{s.programa_origen} · {s.institucion_origen.split(" — ")[0]}</div>
                </div>
                <Estado e={s.estado} />
                <Boton href={paso.href(s.id)} variante={s.estado === "en_revision" ? "primario" : "secundario"}>{paso.texto} <ArrowRight size={16} /></Boton>
              </li>
            );
          })}
        </ul>
      </Hoja>

      <div className="grid md:grid-cols-3 gap-6">
        <Hoja className="md:col-span-2">
          <div className="flex items-baseline justify-between mb-4"><h2 className="text-lg font-semibold">Plan de {activo.nombre}</h2><span className="text-sm text-[var(--tinta-2)]">{conSyllabus} de {asignaturasDemo.length} syllabus cargados</span></div>
          <MapaPlan asignaturas={asignaturasDemo} colorDe={(a) => (a.syllabus === "cargado" ? "syllabus" : "sin_syllabus")} leyenda={["syllabus", "sin_syllabus"]} />
          <div className="mt-5 flex flex-wrap gap-2">
            <Boton href="/plan" variante="secundario"><Upload size={16} /> Cargar syllabus</Boton>
            <p className="text-sm text-[var(--tinta-2)] self-center">Sin syllabus la IA no puede comparar esa asignatura.</p>
          </div>
        </Hoja>
        <Hoja className="aparece flex flex-col gap-5">
          <div><div className="text-sm text-[var(--tinta-2)]">Propuestas por decidir</div><div className="display text-4xl font-semibold mt-1">{porDecidir}</div></div>
          <div><div className="text-sm text-[var(--tinta-2)]">Créditos homologados este mes</div><div className="display text-4xl font-semibold mt-1">{resumenDemo.creditos_homologados}</div></div>
          <div><div className="text-sm text-[var(--tinta-2)]">Tiempo por homologación</div><div className="display text-4xl font-semibold mt-1">~1 h <span className="text-base text-[var(--tinta-3)] font-normal line-through">4 h</span></div></div>
        </Hoja>
      </div>
    </>
  );
}

function InicioVacio({ nombre }: { nombre: string }) {
  return (
    <>
      <Encabezado titulo={`${nombre} está listo para empezar.`} sub="Todavía no tiene plan de estudios ni solicitudes. El orden recomendado es: primero el plan, luego las reglas, y ya puedes recibir aspirantes." />
      <Hoja>
        <Vacio titulo="Primer paso: cargar el plan de estudios" texto="Sin las asignaturas y sus syllabus la IA no tiene contra qué comparar. Toma unos minutos si tienes los archivos a la mano." accion={<Boton href="/plan" tam="lg">Cargar plan de estudios <ArrowRight size={18} /></Boton>} />
      </Hoja>
    </>
  );
}
