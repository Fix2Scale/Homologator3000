import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import mammoth from "mammoth";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import type { Adjunto } from "@/lib/ia/cliente";
import { extraerSabana, extraerContenidos, preseleccionar, juzgar, type AsignaturaPlan } from "@/lib/ia/tareas";
import type { ContenidoMateria } from "@/lib/ia/esquemas";
import { costoLlamada, type Uso } from "@/modules/homologacion/costo";
import { convertirNota, type EscalaNota } from "@/modules/homologacion/escala";
import { creditosPorHoras } from "@/modules/homologacion/creditos";
import { claveReutilizacion, huellaUnidad, sugerenciaDeMemoria } from "@/modules/homologacion/memoria";

/**
 * Cola de trabajos (tabla `trabajo`). Cada invocación procesa UN trabajo para no pasar de 300 s
 * (límite de Vercel). Tipos:
 *   extraer_documento {documento_id, solicitud_id}  → lee la sábana o los contenidos con IA
 *   evaluar_solicitud {solicitud_id}                → encola una evaluación por materia aprobada
 *   evaluar_unidad    {solicitud_unidad_id, solicitud_id} → memoria o juez, crea la propuesta
 *   indexar_syllabus  {syllabus_id}                 → syllabus del plan destino a esquema canónico
 * Usa service role: todo lo que escribe lleva tenant_id explícito.
 */

type Trabajo = { id: string; tenant_id: string; tipo: string; payload: Record<string, string>; intentos: number };
const MAX_INTENTOS = 3;

export async function encolar(db: SupabaseClient, tenantId: string, tipo: string, payload: Record<string, string>) {
  const { error } = await db.from("trabajo").insert({ tenant_id: tenantId, tipo, payload });
  if (error) throw error;
}

/** Toma el trabajo pendiente más antiguo. La actualización condicional evita que dos procesos tomen el mismo. */
async function tomarTrabajo(db: SupabaseClient, tenantId?: string): Promise<Trabajo | null> {
  for (let i = 0; i < 5; i++) {
    let q = db.from("trabajo").select("id, tenant_id, tipo, payload, intentos").eq("estado", "pendiente").order("creado_en").limit(1);
    if (tenantId) q = q.eq("tenant_id", tenantId);
    const { data } = await q.maybeSingle();
    if (!data) return null;
    const { data: tomado } = await db.from("trabajo")
      .update({ estado: "en_proceso", intentos: data.intentos + 1, actualizado_en: new Date().toISOString() })
      .eq("id", data.id).eq("estado", "pendiente").select("id").maybeSingle();
    if (tomado) return data as Trabajo;
  }
  return null;
}

export async function procesarSiguiente(tenantId?: string): Promise<{ procesado: boolean; tipo?: string; error?: string }> {
  const db = crearClienteAdmin();
  const t = await tomarTrabajo(db, tenantId);
  if (!t) return { procesado: false };
  try {
    if (t.tipo === "extraer_documento") await extraerDocumento(db, t);
    else if (t.tipo === "evaluar_solicitud") await evaluarSolicitud(db, t);
    else if (t.tipo === "evaluar_unidad") await evaluarUnidad(db, t);
    else if (t.tipo === "indexar_syllabus") await indexarSyllabus(db, t);
    else throw new Error(`Tipo de trabajo desconocido: ${t.tipo}`);
    await db.from("trabajo").update({ estado: "hecho", error: null, actualizado_en: new Date().toISOString() }).eq("id", t.id);
    return { procesado: true, tipo: t.tipo };
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : String(e);
    const reintentar = t.intentos + 1 < MAX_INTENTOS;
    await db.from("trabajo").update({ estado: reintentar ? "pendiente" : "error", error: mensaje, actualizado_en: new Date().toISOString() }).eq("id", t.id);
    if (!reintentar) await alFallar(db, t, mensaje);
    return { procesado: true, tipo: t.tipo, error: mensaje };
  }
}

async function alFallar(db: SupabaseClient, t: Trabajo, mensaje: string) {
  if (t.tipo === "extraer_documento") await db.from("documento").update({ estado: "error", error: mensaje }).eq("id", t.payload.documento_id);
  if (t.tipo === "evaluar_unidad") await cerrarAnalisisSiTermino(db, t.tenant_id, t.payload.solicitud_id);
}

/** Registra el consumo de cada llamada (A2). Un modelo sin precio no detiene el proceso. */
const registrarConsumo = (db: SupabaseClient, t: Trabajo, solicitudId: string | null) => (paso: string) => async (uso: Uso) => {
  let costo = 0;
  try { costo = costoLlamada(uso); } catch { /* precio desconocido: queda en 0 y se ve en la vista de costos */ }
  await db.from("consumo_ia").insert({
    tenant_id: t.tenant_id, solicitud_id: solicitudId, trabajo_id: t.id, paso, modelo: uso.modelo,
    tokens_entrada: uso.tokens_entrada, tokens_salida: uso.tokens_salida, tokens_cache_lectura: uso.tokens_cache_lectura ?? 0,
    lote: Boolean(uso.lote), costo_usd: costo,
  });
};

async function descargarAdjunto(db: SupabaseClient, ruta: string, mime: string | null, nombre: string): Promise<Adjunto> {
  const { data, error } = await db.storage.from("documentos").download(ruta);
  if (error || !data) throw new Error(`No se pudo leer el archivo ${nombre}.`);
  const buf = Buffer.from(await data.arrayBuffer());
  const tipo = mime ?? "";
  if (tipo === "application/pdf" || nombre.toLowerCase().endsWith(".pdf")) return { tipo: "pdf", base64: buf.toString("base64") };
  if (/^image\/(png|jpeg|webp|gif)$/.test(tipo)) return { tipo: "imagen", base64: buf.toString("base64"), mime: tipo as "image/png" };
  if (nombre.toLowerCase().endsWith(".docx")) return { tipo: "texto", texto: (await mammoth.extractRawText({ buffer: buf })).value, titulo: nombre };
  if (tipo.startsWith("text/")) return { tipo: "texto", texto: buf.toString("utf8"), titulo: nombre };
  throw new Error(`Formato no soportado: ${nombre}. Usa PDF, Word (.docx) o una foto.`);
}

const normalizar = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");

/** Identidad de una materia externa: misma institución + mismo código/nombre = misma materia. */
const huellaMateria = (institucion: string, m: { codigo: string | null; nombre: string }) =>
  huellaUnidad({ nombre: `${normalizar(institucion)}|${normalizar(m.codigo ?? "")}|${normalizar(m.nombre)}` });

async function obtenerOCrearUnidad(db: SupabaseClient, institucion: { codigo: string | null; nombre: string }, m: { codigo: string | null; nombre: string; creditos?: number | null; horas?: number | null }, canonico: Record<string, unknown>) {
  const huella = huellaMateria(institucion.nombre, m);
  const { data: existente } = await db.from("unidad_academica_externa").select("id, canonico, veces_vista").eq("huella", huella).maybeSingle();
  if (existente) {
    await db.from("unidad_academica_externa").update({ canonico: { ...existente.canonico, ...canonico }, veces_vista: existente.veces_vista + 1 }).eq("id", existente.id);
    return { id: existente.id as string, huella };
  }
  const { data, error } = await db.from("unidad_academica_externa").insert({
    institucion_codigo: institucion.codigo, institucion_nombre: institucion.nombre, codigo: m.codigo, nombre: m.nombre,
    creditos: m.creditos ?? null, horas: m.horas ?? null, canonico: { institucion: institucion.nombre, nombre: m.nombre, codigo: m.codigo, ...canonico }, huella,
  }).select("id").single();
  if (error) throw error;
  return { id: data.id as string, huella };
}

async function escalaDe(db: SupabaseClient, tenantId: string, institucion: { codigo: string | null; nombre: string }): Promise<EscalaNota | null> {
  const { data } = await db.from("escala_nota").select("institucion_origen_codigo, institucion_origen_nombre, tipo, reglas").eq("tenant_id", tenantId);
  const fila = (data ?? []).find((e) => (institucion.codigo && e.institucion_origen_codigo === institucion.codigo) || normalizar(e.institucion_origen_nombre) === normalizar(institucion.nombre))
    ?? (data ?? []).find((e) => normalizar(institucion.nombre).startsWith(normalizar(e.institucion_origen_nombre)));
  return fila ? ({ tipo: fila.tipo, institucion: fila.institucion_origen_nombre, reglas: fila.reglas } as EscalaNota) : null;
}

async function reglasDe(db: SupabaseClient, tenantId: string, programaId: string | null) {
  const { data } = await db.from("regla_homologacion").select("*").eq("tenant_id", tenantId);
  const propia = (data ?? []).find((r) => r.programa_id === programaId) ?? (data ?? []).find((r) => r.programa_id === null);
  return {
    umbral_automatico: Number(propia?.umbral_automatico ?? 90), umbral_revision: Number(propia?.umbral_revision ?? 70),
    horas_por_credito: Number(propia?.horas_por_credito ?? 48), nota_minima: propia?.nota_minima != null ? Number(propia.nota_minima) : null,
    semestre_minimo: propia?.semestre_minimo ?? null, asignaturas_excluidas: (propia?.asignaturas_excluidas ?? []) as string[],
    instrucciones_adicionales: (propia?.instrucciones_adicionales ?? null) as string | null,
  };
}

async function solicitudDe(db: SupabaseClient, id: string) {
  const { data, error } = await db.from("solicitud").select("id, tenant_id, tipo, estado, programa_destino_id, plan_destino_id, institucion_origen_codigo, institucion_origen_nombre").eq("id", id).single();
  if (error) throw error;
  return { ...data, institucion: { codigo: data.institucion_origen_codigo as string | null, nombre: (data.institucion_origen_nombre ?? data.institucion_origen_codigo ?? "Institución de origen") as string } };
}

// ---------------------------------------------------------------------------
// extraer_documento
// ---------------------------------------------------------------------------
async function extraerDocumento(db: SupabaseClient, t: Trabajo) {
  const { data: doc, error } = await db.from("documento").select("id, tenant_id, solicitud_id, tipo, nombre_archivo, archivo_path, mime").eq("id", t.payload.documento_id).single();
  if (error) throw error;
  const sol = await solicitudDe(db, doc.solicitud_id);
  const consumo = registrarConsumo(db, t, sol.id);

  if (doc.tipo === "certificado_notas") {
    const adjunto = await descargarAdjunto(db, doc.archivo_path, doc.mime, doc.nombre_archivo);
    const sabana = await extraerSabana(adjunto, consumo);
    const escala = await escalaDe(db, t.tenant_id, sol.institucion);
    const reglas = await reglasDe(db, t.tenant_id, sol.programa_destino_id);
    for (const m of sabana.materias) {
      const unidad = await obtenerOCrearUnidad(db, sol.institucion, { codigo: m.codigo, nombre: m.nombre, creditos: m.creditos, horas: m.horas }, { creditos: m.creditos, horas_totales: m.horas, semestre_origen: m.periodo });
      const conv = escala ? convertirNota(m.nota_original, escala) : null;
      const nota = conv?.ok ? conv.nota : null;
      const aprobada = m.aprobada ?? (nota !== null && reglas.nota_minima !== null ? nota >= reglas.nota_minima : null);
      await db.from("solicitud_unidad").upsert(
        { tenant_id: t.tenant_id, solicitud_id: sol.id, documento_id: doc.id, unidad_externa_id: unidad.id, nota_original: m.nota_original, nota_normalizada: nota, aprobada },
        { onConflict: "solicitud_id,unidad_externa_id" },
      );
    }
    await db.from("documento").update({ estado: "extraido", error: sabana.advertencias.length ? sabana.advertencias.join(" · ") : null }).eq("id", doc.id);
  } else if (doc.tipo === "contenido_programatico" || doc.tipo === "plan_estudios") {
    const adjunto = await descargarAdjunto(db, doc.archivo_path, doc.mime, doc.nombre_archivo);
    const contenidos = await extraerContenidos(adjunto, consumo);
    for (const m of contenidos.materias) {
      const unidad = await obtenerOCrearUnidad(db, sol.institucion, { codigo: m.codigo, nombre: m.nombre, creditos: m.creditos, horas: m.horas_totales }, canonicoDeContenido(m));
      // Si la sábana todavía no se ha leído, la materia queda vinculada sin nota y se completa después.
      const { data: ya } = await db.from("solicitud_unidad").select("id").eq("solicitud_id", sol.id).eq("unidad_externa_id", unidad.id).maybeSingle();
      if (!ya) await db.from("solicitud_unidad").insert({ tenant_id: t.tenant_id, solicitud_id: sol.id, documento_id: doc.id, unidad_externa_id: unidad.id, aprobada: sol.tipo === "asignatura" ? true : null });
    }
    await db.from("documento").update({ estado: "extraido", error: contenidos.advertencias.length ? contenidos.advertencias.join(" · ") : null }).eq("id", doc.id);
  } else {
    // Diploma, acta, buena conducta, identidad: se guardan para Registro, no se leen con IA.
    await db.from("documento").update({ estado: "extraido" }).eq("id", doc.id);
  }

  const { data: docs } = await db.from("documento").select("estado").eq("solicitud_id", sol.id);
  if (sol.estado === "borrador" && (docs ?? []).every((d) => d.estado === "extraido")) {
    await db.from("solicitud").update({ estado: "documentos_cargados", actualizado_en: new Date().toISOString() }).eq("id", sol.id);
  }
}

function canonicoDeContenido(m: ContenidoMateria) {
  return {
    codigo: m.codigo, nombre: m.nombre, creditos: m.creditos, horas_docencia: m.horas_docencia, horas_autonomas: m.horas_autonomas,
    horas_totales: m.horas_totales, descripcion: m.descripcion, contenidos: m.contenidos, criterios_evaluacion: m.criterios_evaluacion,
    resultados_aprendizaje: m.resultados_aprendizaje.map((texto) => ({ texto })),
  };
}

// ---------------------------------------------------------------------------
// evaluar_solicitud y evaluar_unidad
// ---------------------------------------------------------------------------
async function evaluarSolicitud(db: SupabaseClient, t: Trabajo) {
  const sol = await solicitudDe(db, t.payload.solicitud_id);
  // Reprobadas (aprobada = false) no se evalúan; las que no dicen nada sí, y el director decide.
  const { data: unidades } = await db.from("solicitud_unidad").select("id, aprobada").eq("solicitud_id", sol.id);
  const evaluables = (unidades ?? []).filter((u) => u.aprobada !== false);
  for (const u of evaluables) await encolar(db, t.tenant_id, "evaluar_unidad", { solicitud_unidad_id: u.id, solicitud_id: sol.id });
  if (evaluables.length === 0) await cerrarAnalisisSiTermino(db, t.tenant_id, sol.id);
}

async function cerrarAnalisisSiTermino(db: SupabaseClient, tenantId: string, solicitudId: string) {
  const { count } = await db.from("trabajo").select("id", { count: "exact", head: true })
    .eq("tenant_id", tenantId).eq("tipo", "evaluar_unidad").eq("payload->>solicitud_id", solicitudId).in("estado", ["pendiente", "en_proceso"]);
  // El trabajo actual todavía figura en_proceso: termina cuando es el único que queda.
  if ((count ?? 0) <= 1) {
    await db.from("solicitud").update({ estado: "en_revision", actualizado_en: new Date().toISOString() }).eq("id", solicitudId).eq("estado", "analizando");
  }
}

async function planDestino(db: SupabaseClient, sol: Awaited<ReturnType<typeof solicitudDe>>, reglas: Awaited<ReturnType<typeof reglasDe>>): Promise<(AsignaturaPlan & { id: string })[]> {
  let planId = sol.plan_destino_id as string | null;
  if (!planId && sol.programa_destino_id) {
    const { data } = await db.from("plan_de_estudios").select("id").eq("programa_id", sol.programa_destino_id).order("vigente_desde", { ascending: false }).limit(1).maybeSingle();
    planId = data?.id ?? null;
  }
  if (!planId) throw new Error("La solicitud no tiene plan de estudios destino.");
  const { data: asignaturas } = await db.from("asignatura").select("id, codigo, nombre, creditos, semestre, homologable").eq("plan_id", planId);
  const ids = (asignaturas ?? []).map((a) => a.id);
  const { data: syllabus } = ids.length ? await db.from("syllabus").select("asignatura_id, canonico").in("asignatura_id", ids).not("canonico", "is", null) : { data: [] };
  const porAsignatura = new Map((syllabus ?? []).map((s) => [s.asignatura_id, s.canonico]));
  // El semestre mínimo es una regla para quien ya tiene un título (p. ej. tecnólogos del SENA): no aplica a traslados.
  const minimo = sol.tipo === "programa" ? reglas.semestre_minimo : null;
  return (asignaturas ?? [])
    .filter((a) => a.homologable !== false && !reglas.asignaturas_excluidas.includes(a.codigo) && (minimo == null || (a.semestre ?? 0) >= minimo))
    .map((a) => ({ id: a.id, codigo: a.codigo, nombre: a.nombre, creditos: a.creditos, semestre: a.semestre, syllabus: porAsignatura.get(a.id) }));
}

async function evaluarUnidad(db: SupabaseClient, t: Trabajo) {
  const { data: su, error } = await db.from("solicitud_unidad").select("id, solicitud_id, nota_original, unidad:unidad_externa_id (id, nombre, codigo, huella, canonico)").eq("id", t.payload.solicitud_unidad_id).single();
  if (error) throw error;
  const unidad = su.unidad as unknown as { id: string; nombre: string; codigo: string | null; huella: string; canonico: Partial<ContenidoMateria> & { horas_totales?: number } };
  const sol = await solicitudDe(db, su.solicitud_id);
  const reglas = await reglasDe(db, t.tenant_id, sol.programa_destino_id);
  const plan = await planDestino(db, sol, reglas);
  const consumo = registrarConsumo(db, t, sol.id);
  const origen = { ...unidad.canonico, nombre: unidad.nombre, nota_original: su.nota_original ?? undefined };

  const candidatas = await preseleccionar(origen, plan, consumo);
  if (candidatas.length > 0) {
    const porCodigo = new Map(plan.map((a) => [a.codigo, a]));
    const planId = sol.plan_destino_id ?? "plan";
    const claves = candidatas.map((c) => ({ codigo: c.codigo, clave: claveReutilizacion({ institucionOrigen: sol.institucion.codigo ?? sol.institucion.nombre, planDestino: planId, huellasOrigen: [unidad.huella], codigosDestino: [c.codigo] }) }));

    // A1 / N3 · Memoria: si una persona ya decidió esta pareja antes, se propone lo mismo sin llamar al juez.
    const { data: previas } = await db.from("equivalencia").select("clave_reutilizacion, veredicto_humano, revisado_en, justificacion_ia, cobertura_global, confianza_ia")
      .eq("tenant_id", t.tenant_id).in("clave_reutilizacion", claves.map((c) => c.clave)).not("veredicto_humano", "is", null);
    const recordada = claves.map((c) => ({ ...c, previa: sugerenciaDeMemoria((previas ?? []).filter((p) => p.clave_reutilizacion === c.clave)) })).find((c) => c.previa);

    let propuesta: { codigo: string; cobertura_ra: number | null; cobertura_contenidos: number | null; cobertura_global: number; veredicto: string; confianza: number; justificacion: string; evidencia: unknown; origen: "ia" | "memoria" };
    if (recordada?.previa) {
      const p = (previas ?? []).find((x) => x.clave_reutilizacion === recordada.clave && x.revisado_en === recordada.previa!.revisado_en)!;
      propuesta = {
        codigo: recordada.codigo, cobertura_ra: null, cobertura_contenidos: null, cobertura_global: Number(p.cobertura_global ?? 0),
        veredicto: recordada.previa.veredicto_humano!, confianza: Number(p.confianza_ia ?? 0.9), origen: "memoria",
        justificacion: `Esta misma materia de ${sol.institucion.nombre} ya se decidió contra esta asignatura el ${recordada.previa.revisado_en!.slice(0, 10)} (${recordada.previa.veredicto_humano!.replace("_", " ")}). ${p.justificacion_ia ?? ""}`.trim(),
        evidencia: { memoria: true },
      };
    } else {
      const evaluaciones = await juzgar(origen, candidatas.map((c) => porCodigo.get(c.codigo)!), reglas, consumo);
      const mejor = [...evaluaciones].filter((e) => porCodigo.has(e.codigo)).sort((a, b) => b.cobertura_global - a.cobertura_global)[0];
      if (!mejor) throw new Error("El juez no devolvió evaluaciones válidas.");
      const destino = porCodigo.get(mejor.codigo)!;
      const intensidad = creditosPorHoras(unidad.canonico, reglas.horas_por_credito);
      propuesta = {
        codigo: mejor.codigo, cobertura_ra: mejor.cobertura_ra, cobertura_contenidos: mejor.cobertura_contenidos, cobertura_global: Math.round(mejor.cobertura_global),
        veredicto: mejor.veredicto, confianza: mejor.confianza, justificacion: mejor.justificacion, origen: "ia",
        evidencia: { pares: mejor.evidencia, faltantes: mejor.faltantes, intensidad: intensidad.ok ? `${intensidad.detalle} frente a ${destino.creditos} créditos del destino` : intensidad.motivo, alternativas: evaluaciones.filter((e) => e !== mejor).map((e) => ({ codigo: e.codigo, cobertura_global: e.cobertura_global })) },
      };
    }

    const destino = porCodigo.get(propuesta.codigo)!;
    const { data: eq, error: e2 } = await db.from("equivalencia").insert({
      tenant_id: t.tenant_id, plan_destino_id: sol.plan_destino_id, solicitud_id: sol.id, solicitud_unidad_id: su.id,
      cobertura_ra: propuesta.cobertura_ra, cobertura_contenidos: propuesta.cobertura_contenidos, cobertura_global: propuesta.cobertura_global,
      veredicto_ia: propuesta.veredicto, confianza_ia: propuesta.confianza, justificacion_ia: propuesta.justificacion, evidencia: propuesta.evidencia,
      modelo: propuesta.origen === "memoria" ? "memoria" : "claude-sonnet-5-5", origen_propuesta: propuesta.origen,
      clave_reutilizacion: claves.find((c) => c.codigo === propuesta.codigo)!.clave,
    }).select("id").single();
    if (e2) throw e2;
    await db.from("equivalencia_unidad_externa").insert({ equivalencia_id: eq.id, unidad_externa_id: unidad.id });
    await db.from("equivalencia_asignatura").insert({ equivalencia_id: eq.id, asignatura_id: destino.id });
  }
  await cerrarAnalisisSiTermino(db, t.tenant_id, sol.id);
}

// ---------------------------------------------------------------------------
// indexar_syllabus (catálogo del plan destino)
// ---------------------------------------------------------------------------
async function indexarSyllabus(db: SupabaseClient, t: Trabajo) {
  const { data: s, error } = await db.from("syllabus").select("id, archivo_path, asignatura:asignatura_id (nombre, codigo)").eq("id", t.payload.syllabus_id).single();
  if (error) throw error;
  const nombre = s.archivo_path.split("/").at(-1) ?? "syllabus";
  const adjunto = await descargarAdjunto(db, s.archivo_path, nombre.endsWith(".pdf") ? "application/pdf" : null, nombre);
  const r = await extraerContenidos(adjunto, registrarConsumo(db, t, null));
  const asignatura = s.asignatura as unknown as { nombre: string; codigo: string };
  const m = r.materias.find((x) => normalizar(x.nombre) === normalizar(asignatura.nombre)) ?? r.materias[0];
  if (!m) throw new Error("No se encontró el contenido de la asignatura en el archivo.");
  await db.from("syllabus").update({ canonico: canonicoDeContenido(m), estado: "extraido" }).eq("id", s.id);
}
