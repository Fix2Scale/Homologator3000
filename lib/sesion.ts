import { crearClienteServidor, supabaseConfigurado } from "@/lib/supabase/server";
import { tenantDemo } from "@/lib/demo";
import type { Branding } from "@/lib/marca";

export type Sesion = {
  modo: "demo" | "supabase";
  usuario: { id: string; correo: string; nombre: string; rol: string } | null;
  tenant: { id: string; slug: string; nombre: string; branding: Branding };
};

export async function obtenerSesion(): Promise<Sesion> {
  if (!supabaseConfigurado()) return { modo: "demo", usuario: null, tenant: tenantDemo };
  const supabase = await crearClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { modo: "supabase", usuario: null, tenant: tenantDemo };
  const { data: perfil } = await supabase.from("perfil").select("nombre, rol, tenant:tenant_id (id, slug, nombre, branding)").eq("id", user.id).maybeSingle();
  const t = (perfil?.tenant as unknown as Sesion["tenant"] | null) ?? tenantDemo;
  return {
    modo: "supabase",
    usuario: { id: user.id, correo: user.email ?? "", nombre: perfil?.nombre ?? user.email ?? "", rol: perfil?.rol ?? "lectura" },
    tenant: { ...t, branding: { ...tenantDemo.branding, ...(t.branding ?? {}) } },
  };
}
