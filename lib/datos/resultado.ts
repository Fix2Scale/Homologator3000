import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

/**
 * Resultado de una solicitud: lo que ve el estudiante (página con token y PDF) y lo que el personal
 * descarga. Funciona con cualquier cliente: el de la sesión (personal) o el admin (estudiante con token).
 */

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export type LineaResultado = { equivalencia_id: string; codigo: string; asignatura: string; creditos: number; semestre: number; decision: "homologa" | "parcial" | "no_homologa"; nota: number | null; origen: string };
export type Resultado = {
  solicitud: { id: string; tenant_id: string; aspirante: string; documento: string; institucion: string; programa: string; estado: string; programa_codigo: string; plan_version: string };
  universidad: string; logo: string | null; lineas: LineaResultado[]; creditosHomologados: number; creditosPrograma: number;
};

export async function cargarResultado(db: SupabaseClient, solicitudId: string): Promise<Resultado | null> {
  const { data: s } = await db.from("solicitud")
    .select("id, tenant_id, estado, aspirante_nombre, aspirante_documento_tipo, aspirante_documento, institucion_origen_nombre, programa:programa_destino_id (nombre, codigo_interno, creditos_totales), plan:plan_destino_id (version), tenant:tenant_id (nombre, branding)")
    .eq("id", solicitudId).maybeSingle();
  if (!s) return null;
  const { data: eqs } = await db.from("equivalencia")
    .select("id, veredicto_humano, solicitud_unidad:solicitud_unidad_id (nota_normalizada, unidad:unidad_externa_id (nombre)), asignaturas:equivalencia_asignatura (asignatura:asignatura_id (codigo, nombre, creditos, semestre))")
    .eq("solicitud_id", solicitudId).not("veredicto_humano", "is", null);
  const lineasUnicas: LineaResultado[] = [];
  const lineas: LineaResultado[] = (eqs ?? []).flatMap((e) => {
    const su = e.solicitud_unidad as unknown as { nota_normalizada: number | null; unidad: { nombre: string } } | null;
    return ((e.asignaturas ?? []) as unknown as { asignatura: { codigo: string; nombre: string; creditos: number; semestre: number } }[]).map(({ asignatura: a }) => ({
      equivalencia_id: e.id, codigo: a.codigo, asignatura: a.nombre, creditos: a.creditos, semestre: a.semestre,
      decision: e.veredicto_humano, nota: e.veredicto_humano === "homologa" ? su?.nota_normalizada ?? null : null, origen: su?.unidad.nombre ?? "",
    }));
  });
  // Una asignatura destino aparece una sola vez; si alguna propuesta la homologó, cuenta como homologada.
  const porCodigo = new Map<string, LineaResultado>();
  for (const l of lineas) { const prev = porCodigo.get(l.codigo); if (!prev || (prev.decision !== "homologa" && l.decision === "homologa")) porCodigo.set(l.codigo, l); }
  lineasUnicas.push(...[...porCodigo.values()].sort((a, b) => a.semestre - b.semestre || a.codigo.localeCompare(b.codigo)));
  const programa = s.programa as unknown as { nombre: string; codigo_interno: string | null; creditos_totales: number | null } | null;
  return {
    solicitud: {
      id: s.id, tenant_id: s.tenant_id, aspirante: s.aspirante_nombre ?? "", documento: `${s.aspirante_documento_tipo ?? ""} ${s.aspirante_documento ?? ""}`.trim(),
      institucion: s.institucion_origen_nombre ?? "", programa: programa?.nombre ?? "", estado: s.estado, programa_codigo: programa?.codigo_interno ?? "",
      plan_version: (s.plan as unknown as { version: string } | null)?.version ?? "",
    },
    universidad: (s.tenant as unknown as { nombre: string } | null)?.nombre ?? "",
    logo: (s.tenant as unknown as { branding: { logo?: string | null } | null } | null)?.branding?.logo ?? null,
    lineas: lineasUnicas,
    creditosHomologados: lineasUnicas.filter((l) => l.decision === "homologa").reduce((n, l) => n + l.creditos, 0),
    creditosPrograma: programa?.creditos_totales ?? 0,
  };
}

/** PDF del resultado con fuentes estándar (WinAnsi cubre tildes, ñ, ¿ y ¡). */
export async function pdfResultado(r: Resultado, fecha = new Date()): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const tinta = rgb(0.1, 0.12, 0.16), gris = rgb(0.42, 0.45, 0.5);
  let pagina = pdf.addPage([595, 842]);
  let y = 790;
  const texto = (t: string, x: number, tam = 10, fuente = normal, color = tinta) => pagina.drawText(t, { x, y, size: tam, font: fuente, color });
  const cortar = (t: string, max: number, tam = 9) => { let s = t; while (s.length > 3 && normal.widthOfTextAtSize(s, tam) > max) s = s.slice(0, -2); return s === t ? t : `${s.trimEnd()}…`; };

  // Logo de la marca (PNG, ver pestaña Marca) arriba a la derecha; si falla, el PDF sale sin él.
  if (r.logo?.startsWith("data:image/png;base64,")) {
    try {
      const img = await pdf.embedPng(Buffer.from(r.logo.split(",")[1], "base64"));
      const { width, height } = img.scaleToFit(70, 46);
      pagina.drawImage(img, { x: 547 - width, y: 802 - height, width, height });
    } catch { /* logo ilegible: seguimos sin él */ }
  }
  texto(r.universidad, 48, 11, negrita); y -= 22;
  texto("Resultado de homologación", 48, 18, negrita); y -= 26;
  texto(`${r.solicitud.aspirante} · ${r.solicitud.documento}`, 48, 10); y -= 15;
  texto(`De ${r.solicitud.institucion} a ${r.solicitud.programa} (plan ${r.solicitud.plan_version})`, 48, 10, normal, gris); y -= 15;
  texto(`Fecha: ${fecha.toISOString().slice(0, 10)}`, 48, 10, normal, gris); y -= 28;
  texto(`Créditos homologados: ${r.creditosHomologados}${r.creditosPrograma ? ` de ${r.creditosPrograma}` : ""}`, 48, 12, negrita); y -= 26;

  const columnas = [48, 98, 300, 345, 385, 430];
  const encabezado = () => { ["Código", "Asignatura del plan", "Cr.", "Sem.", "Nota", "Decisión"].forEach((t, i) => texto(t, columnas[i], 9, negrita, gris)); y -= 14; };
  encabezado();
  for (const l of r.lineas) {
    if (y < 80) { pagina = pdf.addPage([595, 842]); y = 790; encabezado(); }
    texto(l.codigo, columnas[0], 9); texto(cortar(l.asignatura, 195), columnas[1], 9); texto(String(l.creditos), columnas[2], 9);
    texto(String(l.semestre), columnas[3], 9); texto(l.nota != null ? String(l.nota).replace(".", ",") : "—", columnas[4], 9);
    texto(l.decision === "homologa" ? "Homologada" : "No homologada", columnas[5], 9, l.decision === "homologa" ? negrita : normal);
    y -= 12;
    texto(cortar(`${l.decision === "homologa" ? "Por" : "Comparada con"}: ${l.origen}`, 440, 8), columnas[1], 8, normal, gris);
    y -= 16;
  }
  y -= 14;
  if (y < 110) { pagina = pdf.addPage([595, 842]); y = 790; }
  texto("Para aceptar o apelar este resultado usa el enlace que recibiste. Si apelas, indica la materia y el motivo:", 48, 9, normal, gris); y -= 12;
  texto("el caso vuelve a revisión académica. Sin tu aceptación la homologación no queda en firme.", 48, 9, normal, gris);
  return pdf.save();
}
