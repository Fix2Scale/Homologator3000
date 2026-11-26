import { crearClienteServidor, supabaseConfigurado } from "@/lib/supabase/server";
import { cargarResultado, pdfResultado } from "@/lib/datos/resultado";

/** PDF del resultado para el personal (sesión + RLS). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!supabaseConfigurado()) return new Response("Modo demo: no hay resultado guardado.", { status: 404 });
  const resultado = await cargarResultado(await crearClienteServidor(), id);
  if (!resultado) return new Response("No encontrado", { status: 404 });
  const pdf = await pdfResultado(resultado);
  return new Response(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="resultado_${id.slice(0, 8)}.pdf"`, "Cache-Control": "no-store" } });
}
