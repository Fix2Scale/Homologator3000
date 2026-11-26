import { Encabezado, Hoja, Estado, Ayuda, Vacio } from "@/components/ui";
import { MapaPlan } from "@/components/mapa-plan";
import { PlanDemo } from "@/components/plan-demo";
import { SubirSyllabus } from "@/components/solicitud-cliente";
import { ProcesadorCola } from "@/components/solicitud-cliente";
import { obtenerPlan, modoDatos } from "@/lib/datos/consultas";
import { obtenerSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Plan() {
  if (modoDatos() === "demo") return <PlanDemo />;
  const [{ programa, asignaturas }, sesion] = await Promise.all([obtenerPlan(), obtenerSesion()]);
  const db = await crearClienteServidor();
  const { count: pendientes } = await db.from("trabajo").select("id", { count: "exact", head: true }).eq("tipo", "indexar_syllabus").in("estado", ["pendiente", "en_proceso"]);
  if (!programa) return <><Encabezado titulo="Plan de estudios" /><Hoja><Vacio titulo="No hay programas cargados" texto="Carga el programa y su plan de estudios en la base de datos para empezar." /></Hoja></>;

  const semestres = Array.from(new Set(asignaturas.map((a) => a.semestre))).sort((a, b) => a - b);
  const faltan = asignaturas.filter((a) => a.syllabus !== "cargado").length;
  return (
    <>
      <Encabezado titulo="Plan de estudios" sub={`${programa.nombre} · plan ${programa.planVersion} · ${programa.creditos} créditos.`} />
      <div className="mb-4"><ProcesadorCola activo={(pendientes ?? 0) > 0} pendientes={pendientes ?? 0} /></div>
      <Hoja className="mb-6"><MapaPlan asignaturas={asignaturas} colorDe={(a) => (a.syllabus === "cargado" ? "syllabus" : "sin_syllabus")} leyenda={["syllabus", "sin_syllabus"]} /></Hoja>
      {faltan > 0 && <div className="mb-6"><Ayuda><strong>Faltan {faltan} syllabus.</strong> Sin syllabus la IA compara solo por nombre y créditos, con menos confianza. Súbelos en Word o PDF en la fila de cada asignatura.</Ayuda></div>}
      <div className="space-y-4">
        {semestres.map((s) => {
          const lista = asignaturas.filter((a) => a.semestre === s);
          return (
            <Hoja key={s} relleno={false}>
              <div className="px-6 py-3 border-b border-[var(--regla)] flex justify-between text-sm"><span className="font-semibold">Semestre {s}</span><span className="text-[var(--tinta-2)]">{lista.reduce((n, a) => n + a.creditos, 0)} créditos</span></div>
              <ul>{lista.map((a) => (
                <li key={a.codigo} className="flex items-center gap-4 px-6 py-3 border-t border-[var(--regla)] first:border-t-0 text-[15px]">
                  <span className="mono text-sm text-[var(--tinta-3)] w-12">{a.codigo}</span><span className="flex-1">{a.nombre}</span><span className="mono text-sm text-[var(--tinta-2)]">{a.creditos} cr.</span><Estado e={a.syllabus} />
                  {a.id && <SubirSyllabus tenantId={sesion.tenant.id} asignaturaId={a.id} />}
                </li>))}</ul>
            </Hoja>
          );
        })}
      </div>
    </>
  );
}
