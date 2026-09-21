import { notFound } from "next/navigation";
import { Encabezado, Pasos, Vacio, Boton, Ayuda } from "@/components/ui";
import { RevisionPropuestas } from "@/components/revision-propuestas";
import { solicitudesDemo, equivalenciasDemo, reglasDemo, asignaturasDemo, programaDemo } from "@/lib/demo";

export default async function Homologacion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = solicitudesDemo.find((x) => x.id === id);
  if (!s) notFound();
  const eqs = s.id === "sol-001" ? equivalenciasDemo : [];
  return (
    <>
      <Encabezado titulo={`Decidir: ${s.aspirante}`} sub={`${s.programa_origen} (${s.institucion_origen.split(" — ")[0]}) → ${s.programa_destino}. La IA ya comparó los documentos con cada syllabus. Tú decides propuesta por propuesta.`} volver={{ href: `/solicitudes/${s.id}`, texto: "Documentos de la solicitud" }} />
      <Pasos pasos={["Datos", "Documentos", "Análisis", "Decisión", "Acta"]} actual={eqs.length ? 3 : 2} />
      {eqs.length === 0 ? (
        <Vacio titulo="El análisis todavía no terminó" texto="Cuando la IA termine de leer los documentos, aquí aparecerán las propuestas para que decidas una por una." accion={<Boton href={`/solicitudes/${s.id}`} variante="secundario">Volver a los documentos</Boton>} />
      ) : (
        <>
          <div className="mb-6"><Ayuda>Se consideraron asignaturas desde {reglasDemo.semestre_minimo}º semestre según las reglas de {programaDemo.nombre}. Las notas del SENA se registran como {reglasDemo.escala_notas.SENA["A (Aprobado)"]}. Puedes cambiar cualquier decisión hasta generar el acta.</Ayuda></div>
          <RevisionPropuestas equivalencias={eqs} asignaturas={asignaturasDemo} umbrales={{ automatico: reglasDemo.umbral_automatico, revision: reglasDemo.umbral_revision }} creditosPrograma={programaDemo.snies.creditos} excluidas={reglasDemo.asignaturas_excluidas} notaEquivalente={reglasDemo.escala_notas.SENA["A (Aprobado)"]} />
        </>
      )}
    </>
  );
}
