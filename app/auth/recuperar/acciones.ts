"use server";
import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";

/**
 * Manda el correo de "restablecer contraseña". Flujo implícito: el enlace trae la sesión en el
 * fragmento y funciona aunque se abra en otro navegador o en el celular.
 * Siempre responde lo mismo, exista o no el correo, para no revelar quién tiene cuenta.
 */
export async function enviarRecuperacion(_prev: { enviado?: boolean; error?: string } | undefined, form: FormData) {
  const correo = String(form.get("correo") ?? "").trim();
  if (!correo) return { error: "Escribe tu correo." };
  const h = await headers();
  const origen = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { flowType: "implicit", persistSession: false } });
  const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: `${origen}/auth/restablecer` });
  if (error?.status === 429) return { error: "Se pidieron demasiados enlaces. Espera unos minutos e inténtalo otra vez." };
  return { enviado: true };
}
