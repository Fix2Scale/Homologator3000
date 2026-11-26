import { adminConfigurado, crearClienteAdmin } from "@/lib/supabase/admin";
import { cargarResultado, hashToken, pdfResultado } from "@/lib/datos/resultado";

/** PDF del resultado para el estudiante, autorizado por el token de su enlace. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!adminConfigurado()) return new Response("No disponible", { status: 404 });
  const db = crearClienteAdmin();
  const { data: r } = await db.from("respuesta_estudiante").select("solicitud_id, expira_en").eq("token_hash", hashToken(token)).maybeSingle();
  if (!r || new Date(r.expira_en) < new Date()) return new Response("Enlace no válido o vencido", { status: 404 });
  const resultado = await cargarResultado(db, r.solicitud_id);
  if (!resultado) return new Response("No encontrado", { status: 404 });
  const pdf = await pdfResultado(resultado);
  return new Response(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="resultado_homologacion.pdf"', "Cache-Control": "no-store" } });
}
