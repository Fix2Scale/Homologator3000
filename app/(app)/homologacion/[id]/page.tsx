import { notFound } from "next/navigation";
import { Encabezado, Pasos, Vacio, Boton, Ayuda } from "@/components/ui";
import { RevisionPropuestas } from "@/components/revision-propuestas";
import { obtenerSolicitud, listarPropuestas, obtenerReglas, obtenerEscalas, obtenerPlan, estadoCierre, modoDatos } from "@/lib/datos/consultas";

export const dynamic = "force-dynamic";

export default async function Homologacion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await obtenerSolicitud(id);
  if (!s) notFound();
  const modo = modoDatos();
  const [eqs, reglas, escalas, { programa, asignaturas }, cierre] = await Promise.all([
    listarPropuestas(id), obtenerReglas(s.programa_destino_id), obtenerEscalas(), obtenerPlan(s.programa_destino_id), estadoCierre(id),
  ]);
  // La escala se elige por institución de origen (en el servidor, el procesador ya convirtió las notas).
  const escala = escalas.find((e) => s.institucion_origen.toLowerCase().startsWith(e.institucion.toLowerCase()));
  // En demo la solicitud de ejemplo arranca en revisión aunque su estado guardado sea otro.
  const estadoInicial = modo === "demo" ? "en_revision" : s.estado;
  const listo = eqs.length > 0 && !["borrador", "documentos_cargados", "analizando"].includes(estadoInicial);
  return (
    <>
      <Encabezado titulo={`Decidir: ${s.aspirante}`} sub={`${s.programa_origen ? `${s.programa_origen} (${s.institucion_origen.split(" — ")[0]})` : s.institucion_origen} → ${s.programa_destino}. La IA ya comparó los documentos con cada syllabus. Tú decides propuesta por propuesta.`} volver={{ href: `/solicitudes/${s.id}`, texto: "Documentos de la solicitud" }} />
      <Pasos pasos={["Datos", "Documentos", "Análisis", "Decisión", "Resultado"]} actual={listo ? (["en_revision", "apelada"].includes(estadoInicial) ? 3 : 4) : 2} />
      {!listo ? (
        <Vacio titulo="El análisis todavía no terminó" texto="Cuando la IA termine de leer los documentos, aquí aparecerán las propuestas para que decidas una por una." accion={<Boton href={`/solicitudes/${s.id}`} variante="secundario">Volver a los documentos</Boton>} />
      ) : (
        <>
          <div className="mb-6"><Ayuda>{s.tipo === "programa" && reglas.semestre_minimo ? <>Se consideraron asignaturas desde {reglas.semestre_minimo}º semestre según las reglas de {programa?.nombre ?? "el programa"}. </> : null}{modo === "demo" ? (escala ? <>Las notas de {escala.institucion} se convierten con su escala configurada en Reglas. </> : <>No hay escala de notas para esta institución: configúrala en Reglas. </>) : <>Las notas se convirtieron con la escala de la institución de origen configurada en Reglas. </>}Puedes cambiar cualquier decisión hasta generar el resultado.</Ayuda></div>
          <RevisionPropuestas equivalencias={eqs} asignaturas={asignaturas} umbrales={{ automatico: reglas.umbral_automatico, revision: reglas.umbral_revision }}
            creditosPrograma={programa?.creditos ?? 0} excluidas={reglas.asignaturas_excluidas} escala={escala}
            solicitud={{ aspirante: s.aspirante, documento: s.documento, institucionOrigen: s.institucion_origen.split(" — ")[0], codigoPrograma: programa?.codigo ?? "", versionPlan: programa?.planVersion ?? "" }}
            modo={modo} solicitudId={s.id} estadoInicial={estadoInicial} rondaInicial={cierre.ronda} apelacion={cierre.apelacion} />
        </>
      )}
    </>
  );
}
