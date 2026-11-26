import { notFound } from "next/navigation";
import { Encabezado, Hoja, Boton, Pasos, Ayuda, Estado } from "@/components/ui";
import { obtenerSolicitud, obtenerRequisitos, progresoAnalisis, modoDatos } from "@/lib/datos/consultas";
import { obtenerSesion } from "@/lib/sesion";
import { evaluarChecklist, enumerar } from "@/modules/ingesta/checklist";
import { SubirDocumento, BotonAnalizar, ProcesadorCola } from "@/components/solicitud-cliente";
import { FileText, ArrowRight, CheckCircle2, Circle, Lock } from "lucide-react";

export const dynamic = "force-dynamic";

const pasoDe: Record<string, number> = { borrador: 1, documentos_cargados: 1, analizando: 2, en_revision: 3, aprobada: 4, resultado_enviado: 4, aceptada: 4, apelada: 3, cerrada: 4 };

export default async function DetalleSolicitud({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [s, requisitos, sesion] = await Promise.all([obtenerSolicitud(id), obtenerRequisitos(), obtenerSesion()]);
  if (!s) notFound();
  const modo = modoDatos();
  const checklist = evaluarChecklist(requisitos[s.tipo], s.documentos);
  const { faltanBloqueantes, faltanObligatorios } = checklist;
  const progreso = await progresoAnalisis(s.id);
  const paso = pasoDe[s.estado] ?? 1;
  const yaAnalizada = !["borrador", "documentos_cargados", "analizando"].includes(s.estado);

  const accion = yaAnalizada ? <Boton tam="lg" href={`/homologacion/${s.id}`}>{s.estado === "en_revision" ? "Decidir propuestas" : "Ver decisión y resultado"} <ArrowRight size={18} /></Boton>
    : s.estado === "analizando" ? <Boton tam="lg" disabled>Analizando…</Boton>
    : <BotonAnalizar solicitudId={s.id} habilitado={checklist.puedeAnalizar} modo={modo} />;

  return (
    <>
      <Encabezado titulo={s.aspirante} sub={`${s.programa_origen ? `${s.programa_origen} en ` : ""}${s.institucion_origen} → ${s.programa_destino}. ${s.tipo === "programa" ? "Homologación de programa completo." : s.tipo === "transferencia" ? "Traslado desde otra universidad, sin título." : "Homologación de asignatura."}`} volver={{ href: "/solicitudes", texto: "Solicitudes" }} accion={accion} />
      <Pasos pasos={["Datos", "Documentos", "Análisis", "Decisión", "Resultado"]} actual={paso} />

      <div className="mb-4"><ProcesadorCola activo={modo === "supabase" && progreso.pendientes > 0} pendientes={progreso.pendientes} /></div>
      {s.estado === "analizando" && <div className="mb-6"><Ayuda><strong>La IA está comparando cada materia con el plan.</strong> Para cada una busca las asignaturas candidatas, revisa si ya se decidió antes y, si no, propone con su justificación. Deja esta página abierta: avanza sola.</Ayuda></div>}
      {progreso.errores > 0 && <div className="mb-6"><Ayuda><strong>{progreso.errores === 1 ? "Un paso falló" : `${progreso.errores} pasos fallaron`} después de 3 intentos.</strong> Revisa el documento marcado con error o vuelve a subirlo.</Ayuda></div>}
      {faltanBloqueantes.length > 0 && <div className="mb-6"><Ayuda><strong>No se puede analizar sin {enumerar(faltanBloqueantes.map((r) => r.nombre.toLowerCase()))}.</strong> La universidad los marcó como bloqueantes.</Ayuda></div>}
      {faltanBloqueantes.length === 0 && faltanObligatorios.length > 0 && <div className="mb-6"><Ayuda><strong>Falta {enumerar(faltanObligatorios.map((r) => r.nombre.toLowerCase()))}.</strong> No es bloqueante: el análisis puede seguir y la solicitud queda marcada como incompleta hasta que llegue.</Ayuda></div>}

      <div className="grid md:grid-cols-3 gap-6">
        <Hoja relleno={false} className="md:col-span-2">
          <div className="px-6 py-4 border-b border-[var(--regla)]"><h2 className="text-lg font-semibold">Documentos del aspirante</h2><p className="text-sm text-[var(--tinta-2)]">Sube cada documento en su fila. La IA lee la sábana de notas y los contenidos apenas los subes.</p></div>
          <ul>
            {checklist.requisitos.map((r) => {
              const docs = s.documentos.filter((d) => d.tipo === r.tipo_documento);
              return (
                <li key={r.tipo_documento} className="flex items-start gap-4 px-6 py-4 border-t border-[var(--regla)]">
                  {docs.length ? <CheckCircle2 className="text-[var(--sello-ok)] shrink-0 mt-0.5" size={22} /> : <Circle className="text-[var(--tinta-3)] shrink-0 mt-0.5" size={22} />}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">{r.nombre}
                      {r.bloqueante && <span className="ml-2 inline-flex items-center gap-1 text-xs font-normal text-[var(--sello-no)]"><Lock size={12} /> bloqueante</span>}
                      {!r.obligatorio && <span className="text-[var(--tinta-3)] font-normal text-sm"> · opcional</span>}
                    </div>
                    <div className="text-sm text-[var(--tinta-2)]">{r.descripcion}</div>
                    {docs.map((doc) => (
                      <div key={doc.id ?? doc.nombre} className="mt-2">
                        <div className="inline-flex items-center gap-2 text-sm bg-[var(--hoja-2)] rounded-md px-2.5 py-1"><FileText size={14} /><span className="truncate max-w-[260px]">{doc.nombre}</span><Estado e={doc.estado} /></div>
                        {doc.error && <p className="text-xs text-[var(--tinta-2)] mt-1">{doc.estado === "error" ? "Error: " : "Avisos de la lectura: "}{doc.error}</p>}
                      </div>
                    ))}
                  </div>
                  {!yaAnalizada && <SubirDocumento tenantId={sesion.tenant.id} solicitudId={s.id} tipo={r.tipo_documento} modo={modo} />}
                </li>
              );
            })}
          </ul>
        </Hoja>
        <div className="space-y-4">
          <Hoja className="text-sm space-y-3">
            <div><div className="text-[var(--tinta-3)] text-xs uppercase tracking-wide">Estado</div><div className="mt-1"><Estado e={s.estado} /></div></div>
            <div><div className="text-[var(--tinta-3)] text-xs uppercase tracking-wide">Documento de identidad</div><div className="mono mt-1">{s.documento}</div></div>
            <div><div className="text-[var(--tinta-3)] text-xs uppercase tracking-wide">Creada</div><div className="mono mt-1">{s.creada}</div></div>
          </Hoja>
          <Ayuda>Acepta PDF, Word (.docx) y fotos. Si el documento está escaneado, la IA lo lee igual.</Ayuda>
        </div>
      </div>
    </>
  );
}
