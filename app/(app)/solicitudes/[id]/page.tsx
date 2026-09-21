import { notFound } from "next/navigation";
import { Encabezado, Hoja, Boton, Pasos, Ayuda, Estado } from "@/components/ui";
import { solicitudesDemo } from "@/lib/demo";
import { FileText, Sparkles, ArrowRight, CheckCircle2, Circle, Upload } from "lucide-react";

const requisitos: Record<"programa" | "asignatura" | "transferencia", { tipo: string; nombre: string; que: string }[]> = {
  transferencia: [
    { tipo: "certificado_notas", nombre: "Certificado de calificaciones", que: "Materias aprobadas hasta hoy con nota y créditos. No hace falta diploma: el estudiante no terminó allá." },
    { tipo: "plan_estudios", nombre: "Contenidos programáticos", que: "Qué se enseñó en cada materia aprobada. Casi siempre la otra universidad los entrega en un solo PDF." },
    { tipo: "acta_grado", nombre: "Certificado de buena conducta o paz y salvo", que: "Opcional. Algunos reglamentos lo piden para admitir por traslado." },
  ],
  programa: [
    { tipo: "diploma", nombre: "Diploma o título", que: "Prueba que terminó el programa. PDF o foto legible." },
    { tipo: "certificado_notas", nombre: "Certificado de calificaciones", que: "Lista de materias o competencias aprobadas con su nota y horas. Es el documento más importante." },
    { tipo: "plan_estudios", nombre: "Contenidos programáticos", que: "Qué se enseñó en cada materia. Puede ser un solo PDF del programa o varios archivos." },
    { tipo: "acta_grado", nombre: "Acta de grado", que: "Opcional si el diploma ya tiene fecha y número de registro." },
  ],
  asignatura: [
    { tipo: "contenido_programatico", nombre: "Contenido de la asignatura", que: "Temario, objetivos y bibliografía de la materia cursada." },
    { tipo: "certificado_notas", nombre: "Certificado de la nota", que: "Si ya terminó la materia. Sin nota se puede analizar pero no registrar." },
  ],
};
const pasoDe: Record<string, number> = { borrador: 1, documentos_cargados: 1, analizando: 2, en_revision: 3, aprobada: 4, cerrada: 4 };

export default async function DetalleSolicitud({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = solicitudesDemo.find((x) => x.id === id);
  if (!s) notFound();
  const req = requisitos[s.tipo];
  const cargados = new Set(s.documentos.map((d) => d.tipo));
  const obligatoriosFaltantes = req.filter((r) => r.tipo !== "acta_grado" && !cargados.has(r.tipo));
  const listos = s.documentos.every((d) => d.estado === "extraido");
  const paso = pasoDe[s.estado] ?? 1;

  const accion = s.estado === "en_revision" ? <Boton tam="lg" href={`/homologacion/${s.id}`}>Decidir propuestas <ArrowRight size={18} /></Boton>
    : s.estado === "analizando" ? <Boton tam="lg" disabled><Sparkles size={18} /> Analizando…</Boton>
    : <Boton tam="lg" disabled={obligatoriosFaltantes.length > 0 || !listos}><Sparkles size={18} /> Analizar con IA</Boton>;

  return (
    <>
      <Encabezado titulo={s.aspirante} sub={`${s.programa_origen} en ${s.institucion_origen} → ${s.programa_destino}. ${s.tipo === "programa" ? "Homologación de programa completo." : s.tipo === "transferencia" ? "Traslado desde otra universidad, sin título." : "Homologación de asignatura."}`} volver={{ href: "/solicitudes", texto: "Solicitudes" }} accion={accion} />
      <Pasos pasos={["Datos", "Documentos", "Análisis", "Decisión", "Acta"]} actual={paso} />

      {s.estado === "analizando" && <div className="mb-6"><Ayuda><strong>La IA está leyendo los documentos.</strong> Extrae materias, notas y contenidos, y los compara con cada syllabus del plan. Suele tardar entre 5 y 15 minutos para un programa completo. Te avisamos por correo cuando termine.</Ayuda></div>}
      {obligatoriosFaltantes.length > 0 && <div className="mb-6"><Ayuda><strong>Falta {obligatoriosFaltantes.length === 1 ? "un documento" : `${obligatoriosFaltantes.length} documentos`} para poder analizar:</strong> {obligatoriosFaltantes.map((r) => r.nombre).join(", ")}.</Ayuda></div>}

      <div className="grid md:grid-cols-3 gap-6">
        <Hoja relleno={false} className="md:col-span-2">
          <div className="px-6 py-4 border-b border-[var(--regla)]"><h2 className="text-lg font-semibold">Documentos del aspirante</h2><p className="text-sm text-[var(--tinta-2)]">Marca lo que ya está y lo que falta. Sube lo que falte y el botón de analizar se activa solo.</p></div>
          <ul>
            {req.map((r) => {
              const doc = s.documentos.find((d) => d.tipo === r.tipo);
              return (
                <li key={r.tipo} className="flex items-start gap-4 px-6 py-4 border-t border-[var(--regla)]">
                  {doc ? <CheckCircle2 className="text-[var(--sello-ok)] shrink-0 mt-0.5" size={22} /> : <Circle className="text-[var(--tinta-3)] shrink-0 mt-0.5" size={22} />}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{r.nombre}{r.tipo === "acta_grado" && <span className="text-[var(--tinta-3)] font-normal text-sm"> · opcional</span>}</div>
                    <div className="text-sm text-[var(--tinta-2)]">{r.que}</div>
                    {doc && <div className="mt-2 inline-flex items-center gap-2 text-sm bg-[var(--hoja-2)] rounded-md px-2.5 py-1"><FileText size={14} /><span className="truncate max-w-[260px]">{doc.nombre}</span><Estado e={doc.estado} /></div>}
                  </div>
                  {!doc && <Boton variante="secundario"><Upload size={16} /> Subir</Boton>}
                </li>
              );
            })}
          </ul>
          <div className="m-6 mt-2 border-2 border-dashed border-[var(--regla)] rounded-xl py-8 text-center text-sm text-[var(--tinta-2)]">O arrastra aquí todos los archivos a la vez. El sistema reconoce qué es cada uno.</div>
        </Hoja>
        <div className="space-y-4">
          <Hoja className="text-sm space-y-3">
            <div><div className="text-[var(--tinta-3)] text-xs uppercase tracking-wide">Estado</div><div className="mt-1"><Estado e={s.estado} /></div></div>
            <div><div className="text-[var(--tinta-3)] text-xs uppercase tracking-wide">Documento de identidad</div><div className="mono mt-1">{s.documento}</div></div>
            <div><div className="text-[var(--tinta-3)] text-xs uppercase tracking-wide">Creada</div><div className="mono mt-1">{s.creada}</div></div>
          </Hoja>
          <Ayuda>Acepta PDF, Word y fotos. Si el documento está escaneado, la IA lo lee igual.</Ayuda>
        </div>
      </div>
    </>
  );
}
