import { crearClienteServidor, supabaseConfigurado } from "@/lib/supabase/server";
import { adminConfigurado } from "@/lib/supabase/admin";
import { iaConfigurada } from "@/lib/ia/cliente";
import { procesarSiguiente } from "@/lib/trabajos/procesar";
import { obtenerSesion } from "@/lib/sesion";

export const maxDuration = 300; // límite de Vercel: un trabajo por invocación

/**
 * Procesa el siguiente trabajo de la cola. Dos llamadores:
 *  - La pantalla de la solicitud, mientras hay trabajos pendientes (sesión: solo su universidad).
 *  - Un cron con `Authorization: Bearer $CRON_SECRET` (todas las universidades).
 */
async function manejar(req: Request) {
  if (!supabaseConfigurado() || !adminConfigurado()) return Response.json({ error: "Falta configurar Supabase (incluida SUPABASE_SERVICE_ROLE_KEY)." }, { status: 503 });
  if (!iaConfigurada()) return Response.json({ error: "Falta ANTHROPIC_API_KEY en el servidor." }, { status: 503 });

  const secreto = process.env.CRON_SECRET;
  let tenantId: string | undefined;
  if (secreto && req.headers.get("authorization") === `Bearer ${secreto}`) {
    tenantId = undefined;
  } else {
    const db = await crearClienteServidor();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return Response.json({ error: "No autorizado" }, { status: 401 });
    tenantId = (await obtenerSesion()).tenant.id;
  }
  const r = await procesarSiguiente(tenantId);
  return Response.json(r);
}

export const POST = manejar;
export const GET = manejar;
