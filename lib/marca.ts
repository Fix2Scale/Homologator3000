/**
 * Marca blanca de la universidad: nombre, logo y 4 colores. Se guarda en `tenant.nombre` y
 * `tenant.branding` (jsonb). Sin dependencias de servidor: lo usan el layout, la barra lateral
 * y el editor de la pestaña "Marca".
 *
 * Qué pinta cada color (los colores de las decisiones verde / ámbar / rojo no cambian nunca):
 *  - principal:  botones, enlaces, menú seleccionado y paso actual.
 *  - secundario: cuadro del logo (cuando no hay logo) y franja superior de la barra lateral.
 *  - acento1:    fondo suave de lo resaltado (menú seleccionado, etiquetas). Se aclara solo.
 *  - acento2:    fondo de la página. Se aclara solo, para que el texto siempre se lea.
 */
import type { CSSProperties } from "react";

export type ColoresMarca = { principal: string; secundario: string; acento1: string; acento2: string };
export type Branding = { color: string; nombreCorto: string; logo?: string | null; colores?: Partial<ColoresMarca> };

/** Valores originales del piloto (Fundación Universidad de América): el botón "Volver a la marca de la FUA". */
export const MARCA_FUA = {
  nombre: "Fundación Universidad de América",
  nombreCorto: "U. América",
  logo: null as string | null,
  colores: { principal: "#1f4e8c", secundario: "#0f3d6e", acento1: "#7fa6dc", acento2: "#8fa3bf" } satisfies ColoresMarca,
};

export const ETIQUETAS_COLOR: Record<keyof ColoresMarca, { titulo: string; uso: string }> = {
  principal: { titulo: "Principal", uso: "Botones, enlaces, menú seleccionado y paso actual." },
  secundario: { titulo: "Secundario", uso: "Cuadro del logo cuando no hay imagen y franja superior del menú." },
  acento1: { titulo: "Acento 1", uso: "Fondo suave de lo resaltado: menú seleccionado y etiquetas." },
  acento2: { titulo: "Acento 2", uso: "Tono del fondo de la página. Se aclara solo para que todo se lea." },
};

export const esHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);

/** Completa con los colores de la FUA lo que falte o venga mal. */
export function coloresDe(b: Branding | null | undefined): ColoresMarca {
  const c = b?.colores ?? {};
  const base = { ...MARCA_FUA.colores, ...(esHex(b?.color) && !c.secundario ? { secundario: b!.color } : {}) };
  return {
    principal: esHex(c.principal) ? c.principal : base.principal,
    secundario: esHex(c.secundario) ? c.secundario : base.secundario,
    acento1: esHex(c.acento1) ? c.acento1 : base.acento1,
    acento2: esHex(c.acento2) ? c.acento2 : base.acento2,
  };
}

/**
 * Variables CSS que sobrescriben la paleta de globals.css. Los tonos claros se mezclan con blanco
 * para que cualquier color que se elija deje el texto legible. Con los colores de la FUA el
 * resultado es la paleta original.
 */
export function variablesMarca(c: ColoresMarca): string {
  return [
    `--acta:${c.principal}`,
    `--acta-3:color-mix(in srgb, ${c.principal} 62%, black)`,
    `--acta-2:color-mix(in srgb, ${c.acento1} 20%, white)`,
    `--papel:color-mix(in srgb, ${c.acento2} 9%, white)`,
    `--marca-secundario:${c.secundario}`,
  ].join(";");
}

/** Las mismas variables como objeto de estilo, para la vista previa del editor. */
export function estiloMarca(c: ColoresMarca): CSSProperties {
  return Object.fromEntries(variablesMarca(c).split(";").map((d) => [d.slice(0, d.indexOf(":")), d.slice(d.indexOf(":") + 1)])) as CSSProperties;
}
