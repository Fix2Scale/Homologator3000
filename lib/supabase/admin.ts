import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Cliente con service role. SOLO en el servidor y solo para lo que no tiene sesión de usuario:
 * el procesador de la cola de trabajos y la página pública donde el estudiante responde con su token.
 * Todo lo que escribe debe llevar tenant_id explícito (el service role no pasa por RLS).
 */
export const adminConfigurado = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

export function crearClienteAdmin() {
  if (!adminConfigurado()) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en el entorno del servidor.");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
