import { Encabezado, Hoja, Boton, Estado, Ayuda } from "@/components/ui";
import { MapaPlan } from "@/components/mapa-plan";
import { programaDemo, asignaturasDemo } from "@/lib/demo";
import { Upload } from "lucide-react";

export default function Plan() {
  const semestres = Array.from(new Set(asignaturasDemo.map((a) => a.semestre)));
  const faltan = asignaturasDemo.filter((a) => a.syllabus !== "cargado").length;
  return (
    <>
      <Encabezado titulo="Plan de estudios" sub={`${programaDemo.nombre} · versión ${programaDemo.plan.version} · ${programaDemo.snies.creditos} créditos en ${programaDemo.snies.periodos} semestres, según el registro SNIES.`}
        accion={<Boton tam="lg"><Upload size={18} /> Cargar syllabus</Boton>} />
      <Hoja className="mb-6">
        <MapaPlan asignaturas={asignaturasDemo} colorDe={(a) => (a.syllabus === "cargado" ? "syllabus" : "sin_syllabus")} leyenda={["syllabus", "sin_syllabus"]} />
      </Hoja>
      {faltan > 0 && <div className="mb-6"><Ayuda><strong>Faltan {faltan} syllabus.</strong> Puedes arrastrar los archivos Word o PDF todos juntos; el sistema los reconoce por el código de la asignatura que aparece en el encabezado.</Ayuda></div>}
      <div className="space-y-4">
        {semestres.map((s) => {
          const lista = asignaturasDemo.filter((a) => a.semestre === s);
          return (
            <Hoja key={s} relleno={false}>
              <div className="px-6 py-3 border-b border-[var(--regla)] flex justify-between text-sm"><span className="font-semibold">Semestre {s}</span><span className="text-[var(--tinta-2)]">{lista.reduce((n, a) => n + a.creditos, 0)} créditos</span></div>
              <ul>
                {lista.map((a) => (
                  <li key={a.codigo} className="flex items-center gap-4 px-6 py-3 border-t border-[var(--regla)] first:border-t-0 text-[15px]">
                    <span className="mono text-sm text-[var(--tinta-3)] w-12">{a.codigo}</span>
                    <span className="flex-1">{a.nombre}</span>
                    <span className="mono text-sm text-[var(--tinta-2)]">{a.creditos} cr.</span>
                    <Estado e={a.syllabus} />
                  </li>
                ))}
              </ul>
            </Hoja>
          );
        })}
      </div>
    </>
  );
}
