/**
 * A2 · Costo por homologación. Cada llamada a un modelo se registra en consumo_ia con su costo,
 * calculado aquí. Precios en USD por millón de tokens, API de Anthropic, noviembre de 2026.
 * Actualizar esta tabla cuando cambien los precios; el histórico queda guardado en cada fila.
 */

export type PrecioModelo = { entrada: number; salida: number; cacheLectura: number };

export const PRECIOS_USD_POR_MILLON: Record<string, PrecioModelo> = {
  "claude-haiku-5-5": { entrada: 0.1, salida: 0.5, cacheLectura: 0.01 }, // lectura de caché estimada en 10 % de la entrada: confirmar
  "claude-sonnet-5-5": { entrada: 2, salida: 10, cacheLectura: 0.1 },
  "claude-opus-5-5": { entrada: 4, salida: 20, cacheLectura: 0.2 },
  "claude-fable-5-2": { entrada: 8, salida: 40, cacheLectura: 0.2 },
};

export type Uso = { modelo: string; tokens_entrada: number; tokens_salida: number; tokens_cache_lectura?: number; lote?: boolean };

/** Haiku 5.5 cobra el doble por encima de 100.000 tokens de entrada en una misma llamada. */
const UMBRAL_HAIKU_LARGO = 100_000;

export function costoLlamada(u: Uso): number {
  // Los ids del gateway pueden venir con prefijo de proveedor: "anthropic/claude-sonnet-5-5".
  const id = u.modelo.replace(/^anthropic\//, "");
  const p = PRECIOS_USD_POR_MILLON[id];
  if (!p) throw new Error(`Sin precio para el modelo "${u.modelo}". Agrégalo en modules/homologacion/costo.ts.`);
  const largo = id === "claude-haiku-5-5" && u.tokens_entrada + (u.tokens_cache_lectura ?? 0) > UMBRAL_HAIKU_LARGO;
  const factorLargo = largo ? 5 : 1; // 0,10 → 0,50 USD de entrada; 0,50 → 2,50 USD de salida
  const bruto =
    (u.tokens_entrada * p.entrada * factorLargo + u.tokens_salida * p.salida * factorLargo + (u.tokens_cache_lectura ?? 0) * p.cacheLectura) / 1_000_000;
  return u.lote ? bruto / 2 : bruto;
}

export function resumenCosto(usos: Uso[], tasaCop = 4000) {
  const usd = usos.reduce((s, u) => s + costoLlamada(u), 0);
  return {
    llamadas: usos.length,
    tokens_entrada: usos.reduce((s, u) => s + u.tokens_entrada, 0),
    tokens_salida: usos.reduce((s, u) => s + u.tokens_salida, 0),
    usd: Math.round(usd * 10_000) / 10_000,
    cop: Math.round(usd * tasaCop),
  };
}
