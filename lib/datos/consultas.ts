import "server-only";
import { crearClienteServidor, supabaseConfigurado } from "@/lib/supabase/server";
import {
  solicitudesDemo, equivalenciasDemo, requisitosDemo, escalasDemo, reglasDemo, programaDemo, asignaturasDemo,
  type EquivalenciaDemo, type AsignaturaDemo,
} from "@/lib/demo";
import type { RequisitoDocumento, TipoSolicitud } from "@/modules/ingesta/checklist";
import type { EscalaNota } from "@/modules/homologacion/escala";
import type { EstadoSolicitud } from "@/modules/homologacion/flujo";

/**
 * Lecturas para las pantallas. Con Supabase usan la sesión del usuario (RLS por tenant);
 * sin Supabase devuelven los datos de ejemplo con la misma forma, para no romper el modo demo.
 */

export type DocumentoVista = { id?: string; tipo: string; nombre: string; estado: string; error?: string | null };
export type SolicitudVista = {
  id: string; tipo: TipoSolicitud; aspirante: string; documento: string; institucion_origen: string; programa_origen: string;
  programa_destino: string; programa_destino_id?: string | null; estado: EstadoSolicitud; creada: string; documentos: DocumentoVista[];
};
export type PropuestaVista = EquivalenciaDemo & { origen_propuesta?: "ia" | "memoria"; nota_normalizada?: number | null };
export type ReglasVista = typeof reglasDemo & { id?: string };

export const modoDatos = () => (supabaseConfigurado() ? "supabase" : "demo");

/** El documento del aspirante solo se muestra enmascarado fuera del resultado. */
const enmascarar = (tipo: string | null, num: string | null) => (num ? `${tipo ?? ""} ****${num.replace(/\D/g, "").slice(-4)}`.trim() : "");

const SELECT_SOLICITUD = "id, tipo, estado, creado_en, aspirante_nombre, aspirante_documento_tipo, aspirante_documento, institucion_origen_codigo, institucion_origen_nombre, programa_origen, programa_destino_id, programa:programa_destino_id (nombre)";

function aVista(s: Record<string, unknown>, documentos: DocumentoVista[] = []): SolicitudVista {
  return {
    id: s.id as string, tipo: s.tipo as TipoSolicitud, aspirante: (s.aspirante_nombre as string) ?? "Sin nombre",
    documento: enmascarar(s.aspirante_documento_tipo as string, s.aspirante_documento as string),
    institucion_origen: (s.institucion_origen_nombre as string) ?? (s.institucion_origen_codigo as string) ?? "",
    programa_origen: (s.programa_origen as string) ?? "", programa_destino: (s.programa as { nombre: string } | null)?.nombre ?? "",
    programa_destino_id: s.programa_destino_id as string | null, estado: s.estado as EstadoSolicitud,
    creada: String(s.creado_en ?? "").slice(0, 10), documentos,
  };
}

export async function listarSolicitudes(): Promise<SolicitudVista[]> {
  if (modoDatos() === "demo") return solicitudesDemo as unknown as SolicitudVista[];
  const db = await crearClienteServidor();
  const { data } = await db.from("solicitud").select(SELECT_SOLICITUD).order("creado_en", { ascending: false });
  return (data ?? []).map((s) => aVista(s));
}

export async function obtenerSolicitud(id: string): Promise<SolicitudVista | null> {
  if (modoDatos() === "demo") return (solicitudesDemo.find((s) => s.id === id) as unknown as SolicitudVista) ?? null;
  const db = await crearClienteServidor();
  const { data: s } = await db.from("solicitud").select(SELECT_SOLICITUD).eq("id", id).maybeSingle();
  if (!s) return null;
  const { data: docs } = await db.from("documento").select("id, tipo, nombre_archivo, estado, error").eq("solicitud_id", id).order("creado_en");
  return aVista(s, (docs ?? []).map((d) => ({ id: d.id, tipo: d.tipo, nombre: d.nombre_archivo, estado: d.estado, error: d.error })));
}

export async function obtenerRequisitos(): Promise<Record<TipoSolicitud, RequisitoDocumento[]>> {
  if (modoDatos() === "demo") return requisitosDemo;
  const db = await crearClienteServidor();
  const { data } = await db.from("requisito_documento").select("tipo_solicitud, tipo_documento, nombre, descripcion, obligatorio, bloqueante, orden").order("orden");
  if (!data || data.length === 0) return requisitosDemo; // valores por defecto hasta que la universidad guarde los suyos
  const r: Record<TipoSolicitud, RequisitoDocumento[]> = { transferencia: [], programa: [], asignatura: [] };
  for (const f of data) r[f.tipo_solicitud as TipoSolicitud]?.push({ tipo_documento: f.tipo_documento, nombre: f.nombre, descripcion: f.descripcion ?? undefined, obligatorio: f.obligatorio, bloqueante: f.bloqueante, orden: f.orden });
  return r;
}

export async function obtenerEscalas(): Promise<EscalaNota[]> {
  if (modoDatos() === "demo") return escalasDemo;
  const db = await crearClienteServidor();
  const { data } = await db.from("escala_nota").select("tipo, institucion_origen_nombre, reglas").order("institucion_origen_nombre");
  return (data ?? []).map((e) => ({ tipo: e.tipo, institucion: e.institucion_origen_nombre, reglas: e.reglas }) as EscalaNota);
}

export async function obtenerReglas(programaId?: string | null): Promise<ReglasVista> {
  if (modoDatos() === "demo") return reglasDemo;
  const db = await crearClienteServidor();
  const { data } = await db.from("regla_homologacion").select("*");
  const r = (data ?? []).find((x) => programaId && x.programa_id === programaId) ?? (data ?? []).find((x) => x.programa_id === null) ?? (data ?? [])[0];
  if (!r) return reglasDemo;
  return {
    id: r.id, umbral_automatico: Number(r.umbral_automatico), umbral_revision: Number(r.umbral_revision),
    tope_porcentaje_creditos: r.tope_porcentaje_creditos != null ? Number(r.tope_porcentaje_creditos) : null,
    nota_minima: r.nota_minima != null ? Number(r.nota_minima) : reglasDemo.nota_minima, horas_por_credito: r.horas_por_credito ?? 48,
    semestre_minimo: r.semestre_minimo ?? reglasDemo.semestre_minimo, asignaturas_excluidas: r.asignaturas_excluidas ?? [],
    instrucciones_adicionales: r.instrucciones_adicionales ?? "",
  };
}

export type ProgramaVista = { id: string; nombre: string; codigo: string; creditos: number; planId: string | null; planVersion: string };

export async function listarProgramas(): Promise<ProgramaVista[]> {
  if (modoDatos() === "demo") return [{ id: programaDemo.id, nombre: programaDemo.nombre, codigo: "IQ", creditos: programaDemo.snies.creditos, planId: programaDemo.plan.id, planVersion: programaDemo.plan.version }];
  const db = await crearClienteServidor();
  const { data } = await db.from("programa").select("id, nombre, codigo_interno, creditos_totales, planes:plan_de_estudios (id, version, vigente_desde)").order("nombre");
  return (data ?? []).map((p) => {
    const planes = ((p.planes ?? []) as { id: string; version: string; vigente_desde: string | null }[]).sort((a, b) => (b.vigente_desde ?? "").localeCompare(a.vigente_desde ?? ""));
    return { id: p.id, nombre: p.nombre, codigo: p.codigo_interno ?? "", creditos: p.creditos_totales ?? 0, planId: planes[0]?.id ?? null, planVersion: planes[0]?.version ?? "" };
  });
}

export async function obtenerPlan(programaId?: string | null): Promise<{ programa: ProgramaVista | null; asignaturas: (AsignaturaDemo & { id?: string })[] }> {
  if (modoDatos() === "demo") return { programa: (await listarProgramas())[0], asignaturas: asignaturasDemo };
  const programas = await listarProgramas();
  const programa = programas.find((p) => p.id === programaId) ?? programas[0] ?? null;
  if (!programa?.planId) return { programa, asignaturas: [] };
  const db = await crearClienteServidor();
  const { data } = await db.from("asignatura").select("id, codigo, nombre, creditos, semestre, syllabus (estado, canonico)").eq("plan_id", programa.planId).order("semestre").order("codigo");
  return {
    programa,
    asignaturas: (data ?? []).map((a) => ({
      id: a.id, codigo: a.codigo, nombre: a.nombre, creditos: a.creditos, semestre: a.semestre ?? 0,
      syllabus: ((a.syllabus ?? []) as { canonico: unknown }[]).some((s) => s.canonico) ? "cargado" as const : "pendiente" as const,
    })),
  };
}

/** Propuestas de una solicitud con la forma que usa la pantalla de decisión. */
export async function listarPropuestas(solicitudId: string): Promise<PropuestaVista[]> {
  if (modoDatos() === "demo") return solicitudId === "sol-001" ? equivalenciasDemo : [];
  const db = await crearClienteServidor();
  const { data } = await db.from("equivalencia")
    .select("id, cobertura_global, veredicto_ia, confianza_ia, justificacion_ia, veredicto_humano, origen_propuesta, solicitud_unidad:solicitud_unidad_id (nota_original, nota_normalizada, unidad:unidad_externa_id (nombre, horas, creditos, canonico)), asignaturas:equivalencia_asignatura (asignatura:asignatura_id (codigo, nombre, creditos, semestre))")
    .eq("solicitud_id", solicitudId).order("creado_en");
  return (data ?? []).map((e) => {
    const su = e.solicitud_unidad as unknown as { nota_original: string | null; nota_normalizada: number | null; unidad: { nombre: string; horas: number | null; creditos: number | null; canonico: { horas_totales?: number; horas_docencia?: number; horas_autonomas?: number } } } | null;
    const c = su?.unidad.canonico ?? {};
    const horas = su?.unidad.horas ?? c.horas_totales ?? ((c.horas_docencia ?? 0) + (c.horas_autonomas ?? 0) || 0);
    return {
      id: e.id, cobertura: Math.round(Number(e.cobertura_global ?? 0)), veredicto_ia: e.veredicto_ia, confianza: Number(e.confianza_ia ?? 0),
      justificacion: e.justificacion_ia ?? "", veredicto_humano: e.veredicto_humano ?? undefined, origen_propuesta: e.origen_propuesta,
      nota_normalizada: su?.nota_normalizada ?? null,
      origen: su ? [{ nombre: su.unidad.nombre, horas, creditos_equiv: su.unidad.creditos ? String(su.unidad.creditos) : "", nota: su.nota_original ?? "sin nota" }] : [],
      destino: ((e.asignaturas ?? []) as unknown as { asignatura: { codigo: string; nombre: string; creditos: number; semestre: number } }[]).map((x) => x.asignatura),
    } satisfies PropuestaVista;
  });
}

export async function progresoAnalisis(solicitudId: string) {
  if (modoDatos() === "demo") return { pendientes: 0, errores: 0 };
  const db = await crearClienteServidor();
  const { data } = await db.from("trabajo").select("estado").eq("payload->>solicitud_id", solicitudId);
  return { pendientes: (data ?? []).filter((t) => t.estado === "pendiente" || t.estado === "en_proceso").length, errores: (data ?? []).filter((t) => t.estado === "error").length };
}

export type CostoVista = { solicitud_id: string; aspirante: string; llamadas: number; tokens_entrada: number; tokens_salida: number; costo_usd: number };
export async function costosPorSolicitud(): Promise<CostoVista[]> {
  if (modoDatos() === "demo") return [{ solicitud_id: "sol-001", aspirante: "C. R. Alfonso", llamadas: 24, tokens_entrada: 412_000, tokens_salida: 61_000, costo_usd: 1.08 }];
  const db = await crearClienteServidor();
  const { data } = await db.from("costo_por_solicitud").select("solicitud_id, llamadas, tokens_entrada, tokens_salida, costo_usd");
  const ids = (data ?? []).map((c) => c.solicitud_id);
  const { data: sols } = ids.length ? await db.from("solicitud").select("id, aspirante_nombre").in("id", ids) : { data: [] };
  const nombre = new Map((sols ?? []).map((s) => [s.id, s.aspirante_nombre]));
  return (data ?? []).map((c) => ({ solicitud_id: c.solicitud_id, aspirante: nombre.get(c.solicitud_id) ?? "", llamadas: Number(c.llamadas), tokens_entrada: Number(c.tokens_entrada), tokens_salida: Number(c.tokens_salida), costo_usd: Number(c.costo_usd) }));
}

/** Ronda actual y la última apelación (para mostrar el motivo junto a las materias apeladas). */
export async function estadoCierre(solicitudId: string): Promise<{ ronda: number; apelacion: { ids: string[]; motivo: string } | null }> {
  if (modoDatos() === "demo") return { ronda: 1, apelacion: null };
  const db = await crearClienteServidor();
  const { data } = await db.from("respuesta_estudiante").select("ronda, respuesta, motivo, homologaciones_apeladas").eq("solicitud_id", solicitudId).order("ronda", { ascending: false });
  const apelaciones = (data ?? []).filter((r) => r.respuesta === "apela");
  const ultima = apelaciones[0];
  return { ronda: 1 + apelaciones.length, apelacion: ultima ? { ids: ultima.homologaciones_apeladas ?? [], motivo: ultima.motivo ?? "" } : null };
}
