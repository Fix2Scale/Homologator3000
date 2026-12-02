"use server";
import { revalidatePath } from "next/cache";
import { obtenerSesion } from "@/lib/sesion";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { esDesarrollador } from "@/lib/datos/desarrollador";
import { esHex, MARCA_FUA, type ColoresMarca } from "@/lib/marca";

/** Pestaña "Marca": nombre, logo y colores de la universidad. Solo para desarrolladores (ver desarrollador.ts). */

type Resultado = { ok: true } | { ok: false; error: string };
export type EntradaMarca = { nombre: string; nombreCorto: string; logo: string | null; colores: ColoresMarca };

const LOGO_MAX = 400_000; // caracteres del data URL (~300 KB); el editor lo reduce a 320 px antes de enviarlo

async function guardar(m: EntradaMarca): Promise<Resultado> {
  try {
    const sesion = await obtenerSesion();
    if (sesion.modo !== "supabase" || !sesion.usuario || !esDesarrollador(sesion.usuario.correo)) return { ok: false, error: "Tu usuario no puede cambiar la marca." };
    const nombre = m.nombre.trim(), nombreCorto = m.nombreCorto.trim();
    if (!nombre || nombre.length > 120) return { ok: false, error: "Escribe el nombre de la universidad (máximo 120 caracteres)." };
    if (!nombreCorto || nombreCorto.length > 30) return { ok: false, error: "Escribe un nombre corto (máximo 30 caracteres)." };
    if (m.logo && (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(m.logo) || m.logo.length > LOGO_MAX)) return { ok: false, error: "El logo no es válido o es muy pesado. Prueba con otra imagen." };
    const colores = { principal: m.colores.principal, secundario: m.colores.secundario, acento1: m.colores.acento1, acento2: m.colores.acento2 };
    if (!Object.values(colores).every(esHex)) return { ok: false, error: "Algún color no es válido. Usa el formato #RRGGBB." };

    const db = crearClienteAdmin();
    const { error } = await db.from("tenant").update({
      nombre,
      branding: { color: colores.secundario, nombreCorto, logo: m.logo, colores },
    }).eq("id", sesion.tenant.id);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function guardarMarca(m: EntradaMarca): Promise<Resultado> {
  return guardar(m);
}

export async function restaurarMarcaFUA(): Promise<Resultado> {
  return guardar({ nombre: MARCA_FUA.nombre, nombreCorto: MARCA_FUA.nombreCorto, logo: MARCA_FUA.logo, colores: MARCA_FUA.colores });
}
