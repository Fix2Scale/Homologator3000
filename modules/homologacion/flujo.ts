/**
 * M7 · M8 · Ciclo de vida de una solicitud, incluido el cierre con el estudiante.
 *
 *   borrador → documentos_cargados → analizando → en_revision → aprobada → resultado_enviado
 *   resultado_enviado → aceptada → cerrada            (el caso pasa a Financiera y se exporta al ERP)
 *   resultado_enviado → apelada → en_revision         (vuelve a la cola del revisor, ronda + 1)
 *
 * Sin aceptación la homologación no está cerrada. Cada transición produce un evento para trazabilidad.
 */

export const ESTADOS = [
  "borrador", "documentos_cargados", "analizando", "en_revision", "aprobada",
  "resultado_enviado", "aceptada", "apelada", "rechazada", "cerrada",
] as const;
export type EstadoSolicitud = (typeof ESTADOS)[number];

export type Accion =
  | "cargar_documentos" | "analizar" | "terminar_analisis" | "generar_resultado"
  | "enviar_resultado" | "aceptar" | "apelar" | "reabrir_por_apelacion" | "exportar" | "rechazar";

const TRANSICIONES: Record<Accion, { desde: EstadoSolicitud[]; hacia: EstadoSolicitud }> = {
  cargar_documentos:     { desde: ["borrador"], hacia: "documentos_cargados" },
  analizar:              { desde: ["documentos_cargados"], hacia: "analizando" },
  terminar_analisis:     { desde: ["analizando"], hacia: "en_revision" },
  generar_resultado:     { desde: ["en_revision"], hacia: "aprobada" },
  enviar_resultado:      { desde: ["aprobada"], hacia: "resultado_enviado" },
  aceptar:               { desde: ["resultado_enviado"], hacia: "aceptada" },
  apelar:                { desde: ["resultado_enviado"], hacia: "apelada" },
  reabrir_por_apelacion: { desde: ["apelada"], hacia: "en_revision" },
  exportar:              { desde: ["aceptada"], hacia: "cerrada" },
  rechazar:              { desde: ["documentos_cargados", "en_revision"], hacia: "rechazada" },
};

export type Evento = {
  tipo: "estado" | "decision" | "respuesta_estudiante" | "exportacion";
  estado_anterior?: EstadoSolicitud;
  estado_nuevo?: EstadoSolicitud;
  detalle: Record<string, unknown>;
  actor: "personal" | "estudiante" | "sistema";
  en: string; // ISO
};

export class TransicionInvalida extends Error {}

export function puede(estado: EstadoSolicitud, accion: Accion): boolean {
  return TRANSICIONES[accion].desde.includes(estado);
}

export function accionesDisponibles(estado: EstadoSolicitud): Accion[] {
  return (Object.keys(TRANSICIONES) as Accion[]).filter((a) => puede(estado, a));
}

export function transicionar(
  estado: EstadoSolicitud, accion: Accion,
  opciones: { actor?: Evento["actor"]; detalle?: Record<string, unknown>; en?: Date } = {},
): { estado: EstadoSolicitud; evento: Evento } {
  if (!puede(estado, accion)) {
    throw new TransicionInvalida(`No se puede "${accion}" una solicitud en estado "${estado}".`);
  }
  const hacia = TRANSICIONES[accion].hacia;
  const tipo: Evento["tipo"] = accion === "aceptar" || accion === "apelar" ? "respuesta_estudiante" : accion === "exportar" ? "exportacion" : "estado";
  return {
    estado: hacia,
    evento: {
      tipo, estado_anterior: estado, estado_nuevo: hacia,
      detalle: { accion, ...opciones.detalle },
      actor: opciones.actor ?? (tipo === "respuesta_estudiante" ? "estudiante" : "personal"),
      en: (opciones.en ?? new Date()).toISOString(),
    },
  };
}

/**
 * Respuesta del estudiante. Apelar exige motivo y al menos una materia: sin eso el revisor no sabe
 * qué reconsiderar. Devuelve el nuevo estado y el evento; si apela, el caso queda listo para reabrirse.
 */
export function responderResultado(
  estado: EstadoSolicitud,
  respuesta: { tipo: "acepta" } | { tipo: "apela"; motivo: string; homologaciones: string[] },
  en?: Date,
) {
  if (respuesta.tipo === "acepta") return transicionar(estado, "aceptar", { en });
  const motivo = respuesta.motivo.trim();
  if (motivo.length < 10) throw new TransicionInvalida("Para apelar escribe el motivo (al menos 10 caracteres).");
  if (respuesta.homologaciones.length === 0) throw new TransicionInvalida("Para apelar elige al menos una materia.");
  return transicionar(estado, "apelar", { en, detalle: { motivo, homologaciones: respuesta.homologaciones } });
}

/**
 * Cambio de decisión de una materia (en la primera revisión o tras una apelación).
 * Solo registra el evento: la decisión la toma una persona, nunca el código (ver CLAUDE.md).
 */
export function eventoCambioDecision(
  homologacionId: string, antes: string | undefined, despues: string, ronda: number, en?: Date,
): Evento {
  return {
    tipo: "decision", detalle: { homologacion_id: homologacionId, antes: antes ?? null, despues, ronda },
    actor: "personal", en: (en ?? new Date()).toISOString(),
  };
}
