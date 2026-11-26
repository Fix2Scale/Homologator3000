import Link from "next/link";
import { Encabezado, Hoja, Ayuda } from "@/components/ui";
import { FormularioReglas } from "@/components/formulario-reglas";
import { EditorEscalas, EditorChecklist } from "@/components/editores-reglas";
import { obtenerReglas, obtenerEscalas, obtenerRequisitos, obtenerPlan, modoDatos } from "@/lib/datos/consultas";
import { guardarEscalas, guardarRequisitos } from "@/lib/datos/acciones";

export const dynamic = "force-dynamic";

export default async function Reglas() {
  const modo = modoDatos();
  const [r, escalas, requisitos, { programa, asignaturas }] = await Promise.all([obtenerReglas(), obtenerEscalas(), obtenerRequisitos(), obtenerPlan()]);
  const excluidas = asignaturas.filter((a) => r.asignaturas_excluidas.includes(a.codigo));
  return (
    <>
      <Encabezado titulo="Reglas de homologación" sub={`Lo que la universidad decide y la IA obedece.${programa ? ` Aplican a ${programa.nombre}.` : ""}`} />
      <Hoja className="mb-6 bg-[var(--acta-2)] border-[var(--acta-2)]">
        <div className="text-xs uppercase tracking-wide text-[var(--acta)] mb-2">Con estas reglas, así se comporta el sistema</div>
        <p className="text-[15px] leading-relaxed">
          Si una materia cubre <strong>{r.umbral_automatico}% o más</strong> de lo que exige el syllabus, la IA propone homologarla. Entre <strong>{r.umbral_revision}% y {r.umbral_automatico}%</strong> te la marca para que decidas. Por debajo, propone rechazarla.
          Cuenta <strong>{r.horas_por_credito} horas por crédito</strong>{r.nota_minima != null && <>, exige nota mínima <strong>{r.nota_minima}</strong></>}{r.semestre_minimo ? <>, a quien ya tiene un título solo le mira asignaturas desde <strong>{r.semestre_minimo}º semestre</strong></> : null}{excluidas.length ? <> y nunca homologa {excluidas.map((a) => a.nombre).join(", ")}</> : null}.
        </p>
      </Hoja>

      <FormularioReglas r={r} modo={modo} />

      <div className="grid md:grid-cols-2 gap-6 mt-6">
        <Hoja className="space-y-5">
          <h2 className="text-lg font-semibold">Equivalencia de notas de otras instituciones</h2>
          <p className="text-sm text-[var(--tinta-2)]">Cada institución de origen califica distinto. Di qué nota se registra en el resultado.</p>
          <EditorEscalas iniciales={escalas} guardar={modo === "supabase" ? guardarEscalas : undefined} />
        </Hoja>
        <Hoja className="space-y-5">
          <h2 className="text-lg font-semibold">Documentos que se piden</h2>
          <EditorChecklist iniciales={requisitos} guardar={modo === "supabase" ? guardarRequisitos : undefined} />
        </Hoja>
        <Hoja className="space-y-5 md:col-span-2">
          <h2 className="text-lg font-semibold">Asignaturas que nunca se homologan</h2>
          {excluidas.length ? <ul className="text-sm space-y-1">{excluidas.map((a) => <li key={a.codigo} className="flex justify-between border-b border-[var(--regla)] py-2"><span>{a.nombre}</span><span className="mono text-[var(--tinta-3)]">{a.codigo}</span></li>)}</ul> : <p className="text-sm text-[var(--tinta-2)]">Ninguna. Todas las asignaturas del plan pueden recibir propuestas.</p>}
        </Hoja>
      </div>
      <div className="mt-6"><Ayuda>Los programas y la institución se identifican con el código oficial del Ministerio. <Link href="/snies" className="text-[var(--acta)] underline">Ver el registro SNIES de la universidad</Link>.</Ayuda></div>
    </>
  );
}
