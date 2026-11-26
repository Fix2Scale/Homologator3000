/**
 * M4 · Conversión de notas de la institución de origen a la escala 0-5 del destino.
 * Cada IES de origen tiene su escala (1 a 10, letras, 0 a 100…). Hoy se convierte a mano.
 * Funciones puras: sin acceso a datos, sin React.
 */

export type ReglaRango = { desde: number; hasta: number; nota: number };
export type ReglaLetra = { valor: string; nota: number };

export type EscalaNota =
  | { tipo: "rangos"; institucion: string; reglas: ReglaRango[] }
  | { tipo: "letras"; institucion: string; reglas: ReglaLetra[] };

export type Conversion =
  | { ok: true; nota: number; regla: string }
  | { ok: false; motivo: string };

/** Convierte "4,5", " 4.5 ", "45/50" → número. Devuelve null si no es numérico. */
export function leerNumero(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  const fraccion = limpio.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (fraccion) return Number(fraccion[1]);
  if (!/^-?\d+(?:\.\d+)?$/.test(limpio)) return null;
  return Number(limpio);
}

const normalizarLetra = (s: string) =>
  s.trim().toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");

/**
 * Convierte una nota de origen con la escala de su institución.
 * Rangos: inclusivos en ambos extremos; si dos rangos comparten un borde gana el primero.
 * Letras: compara sin tildes ni mayúsculas, y acepta "A (Aprobado)" contra la regla "A".
 */
export function convertirNota(original: string, escala: EscalaNota): Conversion {
  if (escala.tipo === "rangos") {
    const n = leerNumero(original);
    if (n === null) return { ok: false, motivo: `"${original}" no es una nota numérica y la escala de ${escala.institucion} es por rangos.` };
    const regla = escala.reglas.find((r) => n >= r.desde && n <= r.hasta);
    if (!regla) return { ok: false, motivo: `La nota ${n} está fuera de los rangos configurados para ${escala.institucion}.` };
    return { ok: true, nota: regla.nota, regla: `${regla.desde}–${regla.hasta} → ${regla.nota}` };
  }
  const texto = normalizarLetra(original);
  // "A (Aprobado)" y "4.5 A" (formato del certificado SENA) traen la letra como palabra suelta.
  const palabras = texto.split(/[\s()\-–:,]+/).filter(Boolean);
  const regla =
    escala.reglas.find((r) => normalizarLetra(r.valor) === texto) ??
    escala.reglas.find((r) => palabras.includes(normalizarLetra(r.valor)));
  if (!regla) return { ok: false, motivo: `"${original}" no está en la tabla de letras de ${escala.institucion}.` };
  return { ok: true, nota: regla.nota, regla: `${regla.valor} → ${regla.nota}` };
}

export type ProblemaEscala = { tipo: "solapamiento" | "hueco" | "fuera_de_escala" | "rango_invertido" | "vacia"; detalle: string };

/**
 * Revisa una escala antes de guardarla: rangos invertidos, solapados, huecos entre rangos
 * y notas destino fuera de 0-5. Un hueco es un aviso (puede ser intencional), no un error.
 */
export function validarEscala(escala: EscalaNota): ProblemaEscala[] {
  const problemas: ProblemaEscala[] = [];
  if (escala.reglas.length === 0) return [{ tipo: "vacia", detalle: "La escala no tiene reglas." }];
  for (const r of escala.reglas) {
    if (r.nota < 0 || r.nota > 5) problemas.push({ tipo: "fuera_de_escala", detalle: `La nota destino ${r.nota} está fuera de 0 a 5.` });
  }
  if (escala.tipo === "rangos") {
    for (const r of escala.reglas) {
      if (r.desde > r.hasta) problemas.push({ tipo: "rango_invertido", detalle: `El rango ${r.desde}–${r.hasta} está invertido.` });
    }
    const orden = [...escala.reglas].sort((a, b) => a.desde - b.desde);
    for (let i = 1; i < orden.length; i++) {
      const prev = orden[i - 1], act = orden[i];
      if (act.desde < prev.hasta) problemas.push({ tipo: "solapamiento", detalle: `${prev.desde}–${prev.hasta} y ${act.desde}–${act.hasta} se solapan.` });
      // Con notas enteras, 2 y 3 son contiguos; con decimales cualquier salto mayor a 1 se avisa.
      else if (act.desde - prev.hasta > 1) problemas.push({ tipo: "hueco", detalle: `No hay regla entre ${prev.hasta} y ${act.desde}.` });
    }
  }
  return problemas;
}
