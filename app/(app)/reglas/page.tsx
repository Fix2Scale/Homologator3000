"use client";
import { Encabezado, Hoja, Boton, Ayuda } from "@/components/ui";
import { reglasDemo, asignaturasDemo, escalasDemo, requisitosDemo } from "@/lib/demo";
import { EditorEscalas, EditorChecklist } from "@/components/editores-reglas";
import { usePrograma } from "@/lib/programas-store";
import Link from "next/link";

const input = "w-full rounded-lg border border-[var(--regla)] bg-[var(--hoja)] px-4 py-3 text-[15px] mono";
function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-sm font-medium mb-1">{etiqueta}</span>{ayuda && <span className="block text-sm text-[var(--tinta-2)] mb-2">{ayuda}</span>}{children}</label>;
}

export default function Reglas() {
  const { activo } = usePrograma();
  const r = reglasDemo;
  const excluidas = asignaturasDemo.filter((a) => r.asignaturas_excluidas.includes(a.codigo));
  return (
    <>
      <Encabezado titulo="Reglas de homologación" sub={`Lo que la universidad decide y la IA obedece. Aplican a ${activo.nombre}; cada programa puede tener las suyas.`} accion={<Boton tam="lg">Guardar reglas</Boton>} />

      {!activo.conDatos && <div className="mb-6"><Ayuda><strong>{activo.nombre} usa las reglas generales de la universidad.</strong> Cambia cualquier valor y se guardará solo para este programa.</Ayuda></div>}
      <Hoja className="mb-6 bg-[var(--acta-2)] border-[var(--acta-2)]">
        <div className="text-xs uppercase tracking-wide text-[var(--acta)] mb-2">Con estas reglas, así se comporta el sistema</div>
        <p className="text-[15px] leading-relaxed">
          Si una materia cubre <strong>{r.umbral_automatico}% o más</strong> de lo que exige el syllabus, la IA propone homologarla. Entre <strong>{r.umbral_revision}% y {r.umbral_automatico}%</strong> te la marca para que decidas. Por debajo, propone rechazarla.
          Solo mira asignaturas desde <strong>{r.semestre_minimo}º semestre</strong>, cuenta <strong>{r.horas_por_credito} horas por crédito</strong>, exige nota mínima <strong>{r.nota_minima}</strong>, {activo.conDatos ? <> y nunca homologa {excluidas.map((a) => a.nombre).join(", ")}.</> : "."}
        </p>
      </Hoja>

      <div className="grid md:grid-cols-2 gap-6">
        <Hoja className="space-y-5">
          <h2 className="text-lg font-semibold">Cuándo proponer homologar</h2>
          <Campo etiqueta="Proponer homologar desde (%)" ayuda="Cobertura mínima de resultados de aprendizaje y contenidos."><input className={input} type="number" defaultValue={r.umbral_automatico} /></Campo>
          <Campo etiqueta="Pedir tu decisión desde (%)" ayuda="Zona gris. Por debajo de esto la IA propone rechazar."><input className={input} type="number" defaultValue={r.umbral_revision} /></Campo>
          <Campo etiqueta="Tope de créditos homologables (% del programa)" ayuda="Deja vacío si el reglamento no fija tope."><input className={input} type="number" placeholder="Sin tope" defaultValue={r.tope_porcentaje_creditos ?? ""} /></Campo>
        </Hoja>
        <Hoja className="space-y-5">
          <h2 className="text-lg font-semibold">Cómo contar créditos y notas</h2>
          <Campo etiqueta="Horas por crédito" ayuda="Para convertir programas que reportan horas, como el SENA."><input className={input} type="number" defaultValue={r.horas_por_credito} /></Campo>
          <Campo etiqueta="Nota mínima para reconocer (0 a 5)"><input className={input} type="number" step="0.1" defaultValue={r.nota_minima} /></Campo>
          <Campo etiqueta="Semestre mínimo a considerar" ayuda="Para tecnologías el programa no homologa ciencias básicas."><input className={input} type="number" defaultValue={r.semestre_minimo} /></Campo>
        </Hoja>
        <Hoja className="space-y-5">
          <h2 className="text-lg font-semibold">Equivalencia de notas de otras instituciones</h2>
          <p className="text-sm text-[var(--tinta-2)]">Cada institución de origen califica distinto. Di qué nota se registra en el resultado.</p>
          <EditorEscalas iniciales={escalasDemo} />
        </Hoja>
        <Hoja className="space-y-5">
          <h2 className="text-lg font-semibold">Documentos que se piden</h2>
          <EditorChecklist iniciales={requisitosDemo} />
        </Hoja>
        <Hoja className="space-y-5">
          <h2 className="text-lg font-semibold">Asignaturas que nunca se homologan</h2>
          <ul className="text-sm space-y-1">{(activo.conDatos ? excluidas : []).map((a) => <li key={a.codigo} className="flex justify-between border-b border-[var(--regla)] py-2"><span>{a.nombre}</span><span className="mono text-[var(--tinta-3)]">{a.codigo}</span></li>)}</ul>
          <Boton variante="secundario">+ Agregar asignatura</Boton>
        </Hoja>
        <Hoja className="md:col-span-2 space-y-3">
          <h2 className="text-lg font-semibold">Instrucciones adicionales para la IA</h2>
          <p className="text-sm text-[var(--tinta-2)]">Escríbelo como se lo explicarías a un docente nuevo. Se aplica en cada análisis.</p>
          <textarea className="w-full rounded-lg border border-[var(--regla)] px-4 py-3 text-[15px] leading-relaxed" rows={4} defaultValue={r.instrucciones_adicionales} />
        </Hoja>
      </div>
      <div className="mt-6"><Ayuda>Los programas y la institución se identifican con el código oficial del Ministerio. <Link href="/snies" className="text-[var(--acta)] underline">Ver el registro SNIES de la universidad</Link>.</Ayuda></div>
    </>
  );
}
