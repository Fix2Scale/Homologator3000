"use server";
import { revalidatePath } from "next/cache";
import { obtenerSesion } from "@/lib/sesion";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import caso from "@/lib/demo-reinicio/caso.json";

/**
 * "Reiniciar demo": borra el caso ficticio (y lo que se hizo con él durante el demo) y lo
 * restaura tal como quedó en la foto de lib/demo-reinicio/caso.json: en revisión, con las
 * propuestas de la IA esperando decisión. No llama a la IA, así que es instantáneo y gratis.
 * Solo lo pueden usar los correos de DEMO_REINICIO_CORREOS (separados por coma).
 */

type Fila = Record<string, unknown>;

export async function puedeReiniciarDemo(correo: string | undefined) {
  const permitidos = (process.env.DEMO_REINICIO_CORREOS ?? "").split(",").map((c) => c.trim().toLowerCase()).filter(Boolean);
  return Boolean(correo && permitidos.includes(correo.toLowerCase()));
}

export async function reiniciarDemo(): Promise<{ ok: true; solicitudId: string } | { ok: false; error: string }> {
  try {
    const sesion = await obtenerSesion();
    if (!sesion.usuario || !(await puedeReiniciarDemo(sesion.usuario.correo))) return { ok: false, error: "Tu usuario no puede reiniciar el demo." };
    const tenantId = sesion.tenant.id;
    const t = caso.tablas as Record<string, Fila[]>;
    if (t.solicitud[0].tenant_id !== tenantId) return { ok: false, error: "El caso de demo es de otra universidad." };
    const db = crearClienteAdmin();
    const ok = <T extends { error: { message: string } | null }>(r: T, paso: string) => { if (r.error) throw new Error(`${paso}: ${r.error.message}`); return r; };

    // 1. Borrar todas las solicitudes del caso ficticio (la del demo y las que se hayan creado con esa institución).
    const { data: viejas } = ok(await db.from("solicitud").select("id").eq("tenant_id", tenantId).eq("institucion_origen_nombre", caso.institucion), "buscar solicitudes");
    const ids = (viejas ?? []).map((s) => s.id as string);
    if (ids.length) {
      const { data: docs } = ok(await db.from("documento").select("archivo_path").in("solicitud_id", ids), "buscar documentos");
      if (docs?.length) await db.storage.from("documentos").remove(docs.map((d) => d.archivo_path as string));
      ok(await db.from("consumo_ia").delete().in("solicitud_id", ids), "borrar consumo");
      ok(await db.from("trabajo").delete().in("payload->>solicitud_id", ids), "borrar trabajos");
      ok(await db.from("solicitud").delete().in("id", ids), "borrar solicitudes"); // en cascada: documentos, unidades, propuestas, decisiones, respuestas, eventos
    }
    ok(await db.from("escala_nota").delete().eq("tenant_id", tenantId).eq("institucion_origen_nombre", caso.institucion), "borrar escala");
    ok(await db.from("unidad_academica_externa").delete().eq("institucion_nombre", caso.institucion), "borrar materias externas");

    // 2. Restaurar la foto. La solicitud queda a nombre de quien reinicia y con fecha de hoy.
    const ahora = new Date().toISOString();
    const usuarioId = sesion.usuario.id;
    const filas: [string, Fila[]][] = [
      ["escala_nota", t.escala_nota],
      ["unidad_academica_externa", t.unidad_academica_externa],
      ["solicitud", t.solicitud.map((s) => ({ ...s, creado_por: usuarioId, creado_en: ahora, actualizado_en: ahora }))],
      ["documento", t.documento],
      ["solicitud_unidad", t.solicitud_unidad],
      ["equivalencia", t.equivalencia],
      ["equivalencia_asignatura", t.equivalencia_asignatura],
      ["equivalencia_unidad_externa", t.equivalencia_unidad_externa],
      ["evento_solicitud", t.evento_solicitud.map((e) => ({ ...e, actor_id: e.actor_id ? usuarioId : null }))],
      ["consumo_ia", t.consumo_ia.map((c) => ({ ...c, trabajo_id: null }))],
    ];
    for (const [tabla, f] of filas) if (f.length) ok(await db.from(tabla).insert(f), `restaurar ${tabla}`);
    for (const [ruta, base64] of Object.entries(caso.archivos as Record<string, string>)) {
      ok(await db.storage.from("documentos").upload(ruta, Buffer.from(base64, "base64"), { contentType: "application/pdf", upsert: true }), "subir PDF");
    }

    revalidatePath("/", "layout");
    return { ok: true, solicitudId: caso.solicitudId };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
