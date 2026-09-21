"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Encabezado, Hoja, Boton, Estado, Ayuda, Vacio } from "@/components/ui";
import { MapaPlan } from "@/components/mapa-plan";
import { asignaturasDemo } from "@/lib/demo";
import { usePrograma } from "@/lib/programas-store";
import { Upload, FileSpreadsheet, Plus, Trash2 } from "lucide-react";

function PlanInterno() {
  const { activo, quitar } = usePrograma();
  const recienCreado = useSearchParams().get("nuevo") === "1";
  const sub = `${activo.nombre} · plan ${activo.planVersion} · ${activo.creditos ?? "—"} créditos en ${activo.periodos ?? "—"} semestres, según el registro SNIES.`;

  if (!activo.conDatos) {
    return (
      <>
        <Encabezado titulo="Plan de estudios" sub={sub} />
        {recienCreado && <div className="mb-6"><Ayuda><strong>{activo.nombre} quedó creado.</strong> Ya aparece en el selector de la izquierda y hereda las reglas generales. Falta lo más importante: las asignaturas y sus syllabus.</Ayuda></div>}
        <Hoja>
          <Vacio titulo="Este programa aún no tiene asignaturas" texto={`Carga el plan de estudios para que la IA sepa contra qué comparar. Debe sumar ${activo.creditos ?? "los"} créditos del registro SNIES; el sistema te avisa si no cuadra.`} />
          <div className="grid sm:grid-cols-3 gap-3 max-w-3xl mx-auto pb-4">
            {[
              [FileSpreadsheet, "Importar desde Excel", "Una fila por asignatura: código, nombre, créditos, semestre. Te damos la plantilla."],
              [Upload, "Subir todos los syllabus", "Arrastra los Word o PDF. El sistema arma el plan leyendo el encabezado de cada uno."],
              [Plus, "Agregar una a una", "Para planes cortos o para completar lo que falte."],
            ].map(([Icono, t, d]) => {
              const I = Icono as typeof Upload;
              return <button key={t as string} className="text-left rounded-xl border border-[var(--regla)] p-4 hover:border-[var(--acta)] hover:bg-[var(--acta-2)]"><I size={20} className="text-[var(--acta)] mb-2" /><div className="font-medium">{t as string}</div><div className="text-sm text-[var(--tinta-2)] mt-1">{d as string}</div></button>;
            })}
          </div>
        </Hoja>
        <div className="mt-8 flex items-center justify-between text-sm text-[var(--tinta-3)]">
          <span>Creado el {activo.creadoEn} · SNIES: {activo.tituloSnies}</span>
          <button onClick={() => { if (confirm(`¿Eliminar ${activo.nombre}? No tiene asignaturas ni solicitudes, así que no se pierde nada.`)) quitar(activo.id); }} className="inline-flex items-center gap-1 text-[var(--sello-no)] hover:underline"><Trash2 size={14} /> Eliminar programa</button>
        </div>
      </>
    );
  }

  const semestres = Array.from(new Set(asignaturasDemo.map((a) => a.semestre)));
  const faltan = asignaturasDemo.filter((a) => a.syllabus !== "cargado").length;
  return (
    <>
      <Encabezado titulo="Plan de estudios" sub={sub} accion={<Boton tam="lg"><Upload size={18} /> Cargar syllabus</Boton>} />
      <Hoja className="mb-6"><MapaPlan asignaturas={asignaturasDemo} colorDe={(a) => (a.syllabus === "cargado" ? "syllabus" : "sin_syllabus")} leyenda={["syllabus", "sin_syllabus"]} /></Hoja>
      {faltan > 0 && <div className="mb-6"><Ayuda><strong>Faltan {faltan} syllabus.</strong> Puedes arrastrar los archivos Word o PDF todos juntos; el sistema los reconoce por el código de la asignatura que aparece en el encabezado.</Ayuda></div>}
      <div className="space-y-4">
        {semestres.map((s) => {
          const lista = asignaturasDemo.filter((a) => a.semestre === s);
          return (
            <Hoja key={s} relleno={false}>
              <div className="px-6 py-3 border-b border-[var(--regla)] flex justify-between text-sm"><span className="font-semibold">Semestre {s}</span><span className="text-[var(--tinta-2)]">{lista.reduce((n, a) => n + a.creditos, 0)} créditos</span></div>
              <ul>{lista.map((a) => (
                <li key={a.codigo} className="flex items-center gap-4 px-6 py-3 border-t border-[var(--regla)] first:border-t-0 text-[15px]">
                  <span className="mono text-sm text-[var(--tinta-3)] w-12">{a.codigo}</span><span className="flex-1">{a.nombre}</span><span className="mono text-sm text-[var(--tinta-2)]">{a.creditos} cr.</span><Estado e={a.syllabus} />
                </li>))}</ul>
            </Hoja>
          );
        })}
      </div>
    </>
  );
}

export default function Plan() { return <Suspense><PlanInterno /></Suspense>; }
