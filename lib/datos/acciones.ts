"use server";
import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { crearClienteServidor, supabaseConfigurado } from "@/lib/supabase/server";
import { obtenerSesion } from "@/lib/sesion";
import { obtenerRequisitos } from "@/lib/datos/consultas";
import { evaluarChecklist, type RequisitoDocumento, type TipoSolicitud } from "@/modules/ingesta/checklist";
import { transicionar, TransicionInvalida, type Accion, type EstadoSolicitud, type Evento } from "@/modules/homologacion/flujo";
import { validarEscala, type EscalaNota } from "@/modules/homologacion/escala";

/**
 * Acciones del personal (director, revisor, admin). Usan la sesión del usuario: RLS garantiza que
 * solo toquen datos de su universidad. La IA propone; aquí es donde una persona decide.
 */

type Resultado = { ok: true; enlace?: string } | { ok: false; error: string };

async function contexto() {
  if (!supabaseConfigurado()) throw new Error("Modo demo: no hay base de datos para guardar.");
  const sesion = await obtenerSesion();
  if (!sesion.usuario) throw new Error("La sesión expiró. Vuelve a entrar.");
  return { db: await crearClienteServidor(), tenantId: sesion.tenant.id, usuarioId: sesion.usuario.id };
}

async function registrarEvento(db: Awaited<ReturnType<typeof crearClienteServidor>>, tenantId: string, solicitudId: string, ev: Evento, actorId: string | null) {
  await db.from("evento_solicitud").insert({
    tenant_id: tenantId, solicitud_id: solicitudId, tipo: ev.tipo, estado_anterior: ev.estado_anterior ?? null,
    estado_nuevo: ev.estado_nuevo ?? null, detalle: ev.detalle, actor_id: actorId,
  });
}

const error = (e: unknown): Resultado => ({ ok: false, error: e instanceof Error ? e.message : String(e) });

// ---------------------------------------------------------------------------
// Solicitudes y documentos
// ---------------------------------------------------------------------------
export async function crearSolicitud(_prev: Resultado | undefined, form: FormData): Promise<Resultado> {
  let id: string;
  try {
    const { db, tenantId, usuarioId } = await contexto();
    const programaId = String(form.get("programa") ?? "");
    const { data: plan } = await db.from("plan_de_estudios").select("id").eq("programa_id", programaId).order("vigente_desde", { ascending: false }).limit(1).maybeSingle();
    const institucion = String(form.get("institucion") ?? "").trim();
    const nombre = String(form.get("nombre") ?? "").trim();
    if (!nombre || !institucion || !programaId) return { ok: false, error: "Faltan el nombre, la institución de origen o el programa." };
    const { data, error: e } = await db.from("solicitud").insert({
      tenant_id: tenantId, programa_destino_id: programaId, plan_destino_id: plan?.id ?? null, tipo: String(form.get("tipo") ?? "transferencia"),
      aspirante_nombre: nombre, aspirante_documento_tipo: String(form.get("doc_tipo") ?? "CC"), aspirante_documento: String(form.get("doc_numero") ?? "").trim(),
      institucion_origen_codigo: String(form.get("institucion_codigo") ?? "") || null, institucion_origen_nombre: institucion,
      programa_origen: String(form.get("programa_origen") ?? "").trim() || null, estado: "borrador", creado_por: usuarioId,
    }).select("id").single();
    if (e) throw e;
    id = data.id;
  } catch (e) { return error(e); }
  redirect(`/solicitudes/${id}`);
}

/** El archivo ya se subió desde el navegador a Storage (carpeta del tenant); aquí se registra y se encola su lectura. */
export async function registrarDocumento(entrada: { solicitudId: string; tipo: string; nombre: string; ruta: string; mime: string }): Promise<Resultado> {
  try {
    const { db, tenantId } = await contexto();
    if (!entrada.ruta.startsWith(`${tenantId}/`)) throw new Error("Ruta de archivo inválida.");
    const { data, error: e } = await db.from("documento").insert({
      tenant_id: tenantId, solicitud_id: entrada.solicitudId, tipo: entrada.tipo, nombre_archivo: entrada.nombre, archivo_path: entrada.ruta, mime: entrada.mime, estado: "pendiente",
    }).select("id").single();
    if (e) throw e;
    await db.from("trabajo").insert({ tenant_id: tenantId, tipo: "extraer_documento", payload: { documento_id: data.id, solicitud_id: entrada.solicitudId } });
    revalidatePath(`/solicitudes/${entrada.solicitudId}`);
    return { ok: true };
  } catch (e) { return error(e); }
}

export async function analizarSolicitud(solicitudId: string): Promise<Resultado> {
  try {
    const { db, tenantId, usuarioId } = await contexto();
    const { data: s } = await db.from("solicitud").select("tipo, estado").eq("id", solicitudId).single();
    const { data: docs } = await db.from("documento").select("tipo, estado").eq("solicitud_id", solicitudId);
    const requisitos = await obtenerRequisitos();
    const checklist = evaluarChecklist(requisitos[s!.tipo as TipoSolicitud], docs ?? []);
    if (!checklist.puedeAnalizar) return { ok: false, error: "Faltan documentos bloqueantes o hay documentos sin leer todavía." };
    const estado = (s!.estado === "borrador" ? "documentos_cargados" : s!.estado) as EstadoSolicitud;
    const r = transicionar(estado, "analizar", { detalle: { incompleta: !checklist.completa, faltan: checklist.faltanObligatorios.map((x) => x.nombre) } });
    await db.from("solicitud").update({ estado: r.estado, actualizado_en: new Date().toISOString() }).eq("id", solicitudId);
    await db.from("trabajo").insert({ tenant_id: tenantId, tipo: "evaluar_solicitud", payload: { solicitud_id: solicitudId } });
    await registrarEvento(db, tenantId, solicitudId, r.evento, usuarioId);
    revalidatePath(`/solicitudes/${solicitudId}`);
    return { ok: true };
  } catch (e) { return error(e); }
}

// ---------------------------------------------------------------------------
// Decisión (M1 humano) y cierre (M7, M8)
// ---------------------------------------------------------------------------
async function rondaActual(db: Awaited<ReturnType<typeof crearClienteServidor>>, solicitudId: string) {
  const { count } = await db.from("respuesta_estudiante").select("id", { count: "exact", head: true }).eq("solicitud_id", solicitudId).eq("respuesta", "apela");
  return 1 + (count ?? 0);
}

export async function decidirPropuesta(equivalenciaId: string, veredicto: "homologa" | "no_homologa" | null): Promise<Resultado> {
  try {
    const { db, tenantId, usuarioId } = await contexto();
    const { data: eq } = await db.from("equivalencia")
      .select("id, solicitud_id, veredicto_humano, solicitud_unidad:solicitud_unidad_id (nota_normalizada), asignaturas:equivalencia_asignatura (asignatura:asignatura_id (id, creditos, semestre))")
      .eq("id", equivalenciaId).single();
    if (!eq?.solicitud_id) throw new Error("Propuesta no encontrada.");
    const { data: s } = await db.from("solicitud").select("estado").eq("id", eq.solicitud_id).single();
    if (s?.estado !== "en_revision") throw new Error("Solo se puede decidir mientras la solicitud está en revisión.");
    const ronda = await rondaActual(db, eq.solicitud_id);
    await db.from("equivalencia").update({ veredicto_humano: veredicto, revisado_por: veredicto ? usuarioId : null, revisado_en: veredicto ? new Date().toISOString() : null }).eq("id", equivalenciaId);
    const nota = (eq.solicitud_unidad as unknown as { nota_normalizada: number | null } | null)?.nota_normalizada ?? null;
    for (const { asignatura } of (eq.asignaturas ?? []) as unknown as { asignatura: { id: string; creditos: number; semestre: number } }[]) {
      // Dos materias de origen pueden apuntar a la misma asignatura: un "no" de una no borra el "sí" de la otra.
      const { data: actual } = await db.from("homologacion").select("equivalencia_id, decision").eq("solicitud_id", eq.solicitud_id).eq("asignatura_id", asignatura.id).eq("ronda", ronda).maybeSingle();
      const deOtra = actual && actual.equivalencia_id !== equivalenciaId;
      if (deOtra && actual.decision === "homologa" && veredicto !== "homologa") continue;
      if (veredicto) {
        await db.from("homologacion").upsert({
          tenant_id: tenantId, solicitud_id: eq.solicitud_id, equivalencia_id: equivalenciaId, asignatura_id: asignatura.id, ronda,
          nota_asignada: veredicto === "homologa" ? nota : null, creditos_reconocidos: veredicto === "homologa" ? asignatura.creditos : 0,
          semestre: asignatura.semestre, decision: veredicto, decidido_por: usuarioId, decidido_en: new Date().toISOString(),
        }, { onConflict: "solicitud_id,asignatura_id,ronda" });
      } else {
        await db.from("homologacion").delete().eq("solicitud_id", eq.solicitud_id).eq("asignatura_id", asignatura.id).eq("ronda", ronda).eq("equivalencia_id", equivalenciaId);
      }
    }
    await registrarEvento(db, tenantId, eq.solicitud_id, { tipo: "decision", detalle: { equivalencia_id: equivalenciaId, antes: eq.veredicto_humano, despues: veredicto, ronda }, actor: "personal", en: new Date().toISOString() }, usuarioId);
    return { ok: true };
  } catch (e) { return error(e); }
}

/** Generar resultado, reabrir por apelación y marcar exportada. Enviar al estudiante va aparte (crea el enlace). */
export async function avanzarSolicitud(solicitudId: string, accion: Extract<Accion, "generar_resultado" | "reabrir_por_apelacion" | "exportar">): Promise<Resultado> {
  try {
    const { db, tenantId, usuarioId } = await contexto();
    const { data: s } = await db.from("solicitud").select("estado").eq("id", solicitudId).single();
    if (accion === "generar_resultado") {
      const { count } = await db.from("equivalencia").select("id", { count: "exact", head: true }).eq("solicitud_id", solicitudId).is("veredicto_humano", null);
      if ((count ?? 0) > 0) return { ok: false, error: `Faltan ${count} propuestas por decidir.` };
    }
    const r = transicionar(s!.estado as EstadoSolicitud, accion);
    if (accion === "reabrir_por_apelacion") {
      // Las materias apeladas vuelven a quedar sin decidir; el resto de decisiones se conserva.
      const { data: resp } = await db.from("respuesta_estudiante").select("homologaciones_apeladas").eq("solicitud_id", solicitudId).eq("respuesta", "apela").order("ronda", { ascending: false }).limit(1).single();
      const ids = (resp?.homologaciones_apeladas ?? []) as string[];
      if (ids.length) await db.from("equivalencia").update({ veredicto_humano: null, revisado_por: null, revisado_en: null }).in("id", ids).eq("solicitud_id", solicitudId);
    }
    await db.from("solicitud").update({ estado: r.estado, actualizado_en: new Date().toISOString() }).eq("id", solicitudId);
    await registrarEvento(db, tenantId, solicitudId, r.evento, usuarioId);
    revalidatePath(`/homologacion/${solicitudId}`);
    return { ok: true };
  } catch (e) { return e instanceof TransicionInvalida ? { ok: false, error: e.message } : error(e); }
}

/** Crea el enlace único para que el estudiante vea su resultado y acepte o apele. Solo se guarda el hash. */
export async function enviarResultado(solicitudId: string, origen: string): Promise<Resultado> {
  try {
    const { db, tenantId, usuarioId } = await contexto();
    const { data: s } = await db.from("solicitud").select("estado").eq("id", solicitudId).single();
    const r = transicionar(s!.estado as EstadoSolicitud, "enviar_resultado");
    const ronda = await rondaActual(db, solicitudId);
    const token = randomBytes(24).toString("base64url");
    const expira = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    const { error: e } = await db.from("respuesta_estudiante").insert({
      tenant_id: tenantId, solicitud_id: solicitudId, ronda, token_hash: createHash("sha256").update(token).digest("hex"), expira_en: expira,
    });
    if (e) throw e;
    await db.from("solicitud").update({ estado: r.estado, actualizado_en: new Date().toISOString() }).eq("id", solicitudId);
    await registrarEvento(db, tenantId, solicitudId, { ...r.evento, detalle: { ...r.evento.detalle, ronda, expira } }, usuarioId);
    revalidatePath(`/homologacion/${solicitudId}`);
    return { ok: true, enlace: `${origen}/r/${token}` };
  } catch (e) { return e instanceof TransicionInvalida ? { ok: false, error: e.message } : error(e); }
}

// ---------------------------------------------------------------------------
// Reglas (M4, M6)
// ---------------------------------------------------------------------------
export async function guardarEscalas(escalas: EscalaNota[]): Promise<Resultado> {
  try {
    const { db, tenantId } = await contexto();
    for (const e of escalas) {
      const graves = validarEscala(e).filter((p) => p.tipo !== "hueco");
      if (graves.length) return { ok: false, error: `${e.institucion}: ${graves[0].detalle}` };
    }
    await db.from("escala_nota").delete().eq("tenant_id", tenantId);
    if (escalas.length) {
      const { error: e } = await db.from("escala_nota").insert(escalas.map((x) => ({ tenant_id: tenantId, institucion_origen_nombre: x.institucion, tipo: x.tipo, reglas: x.reglas })));
      if (e) throw e;
    }
    revalidatePath("/reglas");
    return { ok: true };
  } catch (e) { return error(e); }
}

export async function guardarRequisitos(porTipo: Record<TipoSolicitud, RequisitoDocumento[]>): Promise<Resultado> {
  try {
    const { db, tenantId } = await contexto();
    await db.from("requisito_documento").delete().eq("tenant_id", tenantId).is("programa_id", null);
    const filas = (Object.entries(porTipo) as [TipoSolicitud, RequisitoDocumento[]][]).flatMap(([tipo, lista]) => lista.map((r, i) => ({
      tenant_id: tenantId, tipo_solicitud: tipo, tipo_documento: r.tipo_documento, nombre: r.nombre, descripcion: r.descripcion ?? null,
      obligatorio: r.obligatorio || r.bloqueante, bloqueante: r.bloqueante, orden: r.orden ?? i,
    })));
    const { error: e } = await db.from("requisito_documento").insert(filas);
    if (e) throw e;
    revalidatePath("/reglas");
    return { ok: true };
  } catch (e) { return error(e); }
}

export async function guardarReglas(_prev: Resultado | undefined, form: FormData): Promise<Resultado> {
  try {
    const { db, tenantId } = await contexto();
    const num = (k: string) => { const v = String(form.get(k) ?? "").trim(); return v === "" ? null : Number(v.replace(",", ".")); };
    const valores = {
      umbral_automatico: num("umbral_automatico"), umbral_revision: num("umbral_revision"), tope_porcentaje_creditos: num("tope"),
      horas_por_credito: num("horas_por_credito"), nota_minima: num("nota_minima"), semestre_minimo: num("semestre_minimo"),
      instrucciones_adicionales: String(form.get("instrucciones") ?? ""),
    };
    if (valores.umbral_automatico == null || valores.umbral_revision == null || valores.umbral_revision > valores.umbral_automatico) {
      return { ok: false, error: "El umbral para pedir tu decisión debe ser menor o igual al de proponer homologar." };
    }
    const id = String(form.get("id") ?? "");
    const { error: e } = id
      ? await db.from("regla_homologacion").update(valores).eq("id", id)
      : await db.from("regla_homologacion").insert({ tenant_id: tenantId, ...valores });
    if (e) throw e;
    revalidatePath("/reglas");
    return { ok: true };
  } catch (e) { return error(e); }
}

// ---------------------------------------------------------------------------
// Catálogo: syllabus del plan destino
// ---------------------------------------------------------------------------
export async function registrarSyllabus(asignaturaId: string, ruta: string): Promise<Resultado> {
  try {
    const { db, tenantId } = await contexto();
    if (!ruta.startsWith(`${tenantId}/`)) throw new Error("Ruta de archivo inválida.");
    const { data, error: e } = await db.from("syllabus").insert({ tenant_id: tenantId, asignatura_id: asignaturaId, archivo_path: ruta, estado: "pendiente" }).select("id").single();
    if (e) throw e;
    await db.from("trabajo").insert({ tenant_id: tenantId, tipo: "indexar_syllabus", payload: { syllabus_id: data.id } });
    revalidatePath("/plan");
    return { ok: true };
  } catch (e) { return error(e); }
}
