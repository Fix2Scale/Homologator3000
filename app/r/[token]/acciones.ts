"use server";
import { revalidatePath } from "next/cache";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/datos/resultado";
import { responderResultado, TransicionInvalida, type EstadoSolicitud } from "@/modules/homologacion/flujo";

/**
 * Respuesta del estudiante. No tiene cuenta: el token del enlace es su credencial. Se valida en el
 * servidor (hash, vigencia, que no haya respondido) y se escribe con service role y tenant_id explícito.
 */
export async function responder(token: string, entrada: { tipo: "acepta" } | { tipo: "apela"; motivo: string; equivalencias: string[] }) {
  try {
    const db = crearClienteAdmin();
    const { data: r } = await db.from("respuesta_estudiante").select("id, tenant_id, solicitud_id, ronda, expira_en, respuesta").eq("token_hash", hashToken(token)).maybeSingle();
    if (!r) return { ok: false as const, error: "El enlace no es válido." };
    if (r.respuesta) return { ok: false as const, error: "Ya respondiste a este resultado." };
    if (new Date(r.expira_en) < new Date()) return { ok: false as const, error: "El enlace venció. Pide uno nuevo a la universidad." };
    const { data: s } = await db.from("solicitud").select("estado").eq("id", r.solicitud_id).eq("tenant_id", r.tenant_id).single();

    if (entrada.tipo === "apela") {
      // Solo puede apelar materias de su propia solicitud.
      const { data: propias } = await db.from("equivalencia").select("id").eq("solicitud_id", r.solicitud_id).in("id", entrada.equivalencias);
      entrada = { ...entrada, equivalencias: (propias ?? []).map((x) => x.id) };
    }
    const t = responderResultado(s!.estado as EstadoSolicitud, entrada.tipo === "acepta" ? { tipo: "acepta" } : { tipo: "apela", motivo: entrada.motivo, homologaciones: entrada.equivalencias });

    await db.from("respuesta_estudiante").update({
      respuesta: entrada.tipo, motivo: entrada.tipo === "apela" ? entrada.motivo.trim() : null,
      homologaciones_apeladas: entrada.tipo === "apela" ? entrada.equivalencias : [], respondido_en: new Date().toISOString(),
    }).eq("id", r.id);
    await db.from("solicitud").update({ estado: t.estado, actualizado_en: new Date().toISOString() }).eq("id", r.solicitud_id).eq("tenant_id", r.tenant_id);
    await db.from("evento_solicitud").insert({
      tenant_id: r.tenant_id, solicitud_id: r.solicitud_id, tipo: t.evento.tipo, estado_anterior: t.evento.estado_anterior,
      estado_nuevo: t.evento.estado_nuevo, detalle: { ...t.evento.detalle, ronda: r.ronda }, actor_id: null,
    });
    revalidatePath(`/r/${token}`);
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, error: e instanceof TransicionInvalida ? e.message : "No se pudo registrar tu respuesta. Intenta de nuevo." };
  }
}
