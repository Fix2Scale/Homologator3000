import { crearClienteServidor, supabaseConfigurado } from "@/lib/supabase/server";
import { cargarResultado } from "@/lib/datos/resultado";
import { generarCSV, nombreArchivo, PLANTILLA_POR_DEFECTO, type PlantillaExportacion } from "@/modules/exportadores/csv";

/**
 * M3 · CSV para el ERP. Solo con el estudiante de acuerdo (aceptada o cerrada): sin aceptación la
 * homologación no está en firme. Usa la plantilla por defecto del tenant si la tiene.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!supabaseConfigurado()) return new Response("Modo demo: el CSV se descarga desde la pantalla de decisión.", { status: 404 });
  const db = await crearClienteServidor();
  const r = await cargarResultado(db, id);
  if (!r) return new Response("No encontrado", { status: 404 });
  if (!["aceptada", "cerrada"].includes(r.solicitud.estado)) return new Response("El estudiante todavía no ha aceptado el resultado.", { status: 409 });
  const { data: p } = await db.from("plantilla_exportacion").select("nombre, separador, columnas").eq("por_defecto", true).limit(1).maybeSingle();
  const plantilla = (p as PlantillaExportacion | null) ?? PLANTILLA_POR_DEFECTO;
  const fecha = new Date().toISOString().slice(0, 10);
  const csv = generarCSV(r.lineas.filter((l) => l.decision === "homologa").map((l) => ({
    documento_aspirante: r.solicitud.documento.replace(/^\S+\s/, ""), nombre_aspirante: r.solicitud.aspirante, codigo_programa: r.solicitud.programa_codigo,
    version_plan: r.solicitud.plan_version, codigo_asignatura: l.codigo, nombre_asignatura: l.asignatura, creditos: l.creditos, semestre: l.semestre,
    nota: l.nota ?? 0, institucion_origen: r.solicitud.institucion, asignaturas_origen: l.origen, fecha_decision: fecha,
  })), plantilla);
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${nombreArchivo(r.solicitud.documento, fecha)}"`, "Cache-Control": "no-store" } });
}
