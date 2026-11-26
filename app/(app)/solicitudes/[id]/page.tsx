import { notFound } from "next/navigation";
import { Encabezado, Hoja, Boton, Pasos, Ayuda, Estado } from "@/components/ui";
import { solicitudesDemo, requisitosDemo } from "@/lib/demo";
import { evaluarChecklist, enumerar } from "@/modules/ingesta/checklist";
import { FileText, Sparkles, ArrowRight, CheckCircle2, Circle, Upload, Lock } from "lucide-react";

const pasoDe: Record<string, number> = { borrador: 1, documentos_cargados: 1, analizando: 2, en_revision: 3, aprobada: 4, cerrada: 4 };

export default async function DetalleSolicitud({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = solicitudesDemo.find((x) => x.id === id);
  if (!s) notFound();
  const checklist = evaluarChecklist(requisitosDemo[s.tipo], s.documentos);
  const { faltanBloqueantes, faltanObligatorios } = checklist;
  const paso = pasoDe[s.estado] ?? 1;

  const accion = s.estado === "en_revision" ? <Boton tam="lg" href={`/homologacion/${s.id}`}>Decidir propuestas <ArrowRight size={18} /></Boton>
    : s.estado === "analizando" ? <Boton tam="lg" disabled><Sparkles size={18} /> Analizando…</Boton>
    : <Boton tam="lg" disabled={!checklist.puedeAnalizar}><Sparkles size={18} /> Analizar con IA</Boton>;

  return (
    <>
      <Encabezado titulo={s.aspirante} sub={`${s.programa_origen} en ${s.institucion_origen} → ${s.programa_destino}. ${s.tipo === "programa" ? "Homologación de programa completo." : s.tipo === "transferencia" ? "Traslado desde otra universidad, sin título." : "Homologación de asignatura."}`} volver={{ href: "/solicitudes", texto: "Solicitudes" }} accion={accion} />
      <Pasos pasos={["Datos", "Documentos", "Análisis", "Decisión", "Acta"]} actual={paso} />

      {s.estado === "analizando" && <div className="mb-6"><Ayuda><strong>La IA está leyendo los documentos.</strong> Extrae materias, notas y contenidos, y los compara con cada syllabus del plan. Suele tardar entre 5 y 15 minutos para un programa completo. Te avisamos por correo cuando termine.</Ayuda></div>}
      {faltanBloqueantes.length > 0 && <div className="mb-6"><Ayuda><strong>No se puede analizar sin {enumerar(faltanBloqueantes.map((r) => r.nombre.toLowerCase()))}.</strong> La universidad los marcó como bloqueantes.</Ayuda></div>}
      {faltanBloqueantes.length === 0 && faltanObligatorios.length > 0 && <div className="mb-6"><Ayuda><strong>Falta {enumerar(faltanObligatorios.map((r) => r.nombre.toLowerCase()))}.</strong> No es bloqueante: el análisis puede seguir y la solicitud queda marcada como incompleta hasta que llegue.</Ayuda></div>}

      <div className="grid md:grid-cols-3 gap-6">
        <Hoja relleno={false} className="md:col-span-2">
          <div className="px-6 py-4 border-b border-[var(--regla)]"><h2 className="text-lg font-semibold">Documentos del aspirante</h2><p className="text-sm text-[var(--tinta-2)]">Marca lo que ya está y lo que falta. Sube lo que falte y el botón de analizar se activa solo.</p></div>
          <ul>
            {checklist.requisitos.map((r) => {
              const doc = s.documentos.find((d) => d.tipo === r.tipo_documento);
              return (
                <li key={r.tipo_documento} className="flex items-start gap-4 px-6 py-4 border-t border-[var(--regla)]">
                  {doc ? <CheckCircle2 className="text-[var(--sello-ok)] shrink-0 mt-0.5" size={22} /> : <Circle className="text-[var(--tinta-3)] shrink-0 mt-0.5" size={22} />}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{r.nombre}
                      {r.bloqueante && <span className="ml-2 inline-flex items-center gap-1 text-xs font-normal text-[var(--sello-no)]"><Lock size={12} /> bloqueante</span>}
                      {!r.obligatorio && <span className="text-[var(--tinta-3)] font-normal text-sm"> · opcional</span>}
                    </div>
                    <div className="text-sm text-[var(--tinta-2)]">{r.descripcion}</div>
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
