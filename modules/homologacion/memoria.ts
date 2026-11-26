/**
 * A1 · Memoria de decisiones. Si la materia X de la IES Y ya se decidió contra la materia Z del plan,
 * la próxima vez se sugiere el mismo resultado sin llamar al juez (ahorra tokens a escala).
 * Lo que se reutiliza es una SUGERENCIA: la decisión de la nueva solicitud la sigue tomando una persona.
 */
import { createHash } from "node:crypto";

export type ParejaDecidida = {
  institucionOrigen: string;      // código SNIES o nombre normalizado si no tiene código
  huellasOrigen: string[];        // unidad_academica_externa.huella de cada unidad externa
  codigosDestino: string[];       // asignatura.codigo en el plan destino
  planDestino: string;            // id o versión del plan: un plan nuevo invalida la memoria
};

const normalizar = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");

/** Clave estable: el orden de las unidades no importa; tildes y mayúsculas tampoco. */
export function claveReutilizacion(p: ParejaDecidida): string {
  const partes = [
    normalizar(p.institucionOrigen),
    normalizar(p.planDestino),
    [...p.huellasOrigen].map(normalizar).sort().join("+"),
    [...p.codigosDestino].map(normalizar).sort().join("+"),
  ];
  return createHash("sha256").update(partes.join("|")).digest("hex");
}

/** Huella del contenido de una unidad externa: mismo nombre y mismos contenidos = misma unidad. */
export function huellaUnidad(u: { nombre: string; contenidos?: string[]; resultados_aprendizaje?: { texto: string }[] }): string {
  const texto = [u.nombre, ...(u.contenidos ?? []), ...(u.resultados_aprendizaje ?? []).map((r) => r.texto)].map(normalizar).join("\n");
  return createHash("sha256").update(texto).digest("hex");
}

export type DecisionPrevia = { veredicto_humano: "homologa" | "parcial" | "no_homologa" | null; revisado_en: string | null; justificacion_ia?: string };

/**
 * Elige la decisión previa a sugerir: la más reciente con veredicto humano.
 * Devuelve null si nunca la decidió una persona (una propuesta de IA sin revisar no se reutiliza).
 */
export function sugerenciaDeMemoria(previas: DecisionPrevia[]): DecisionPrevia | null {
  const decididas = previas.filter((p) => p.veredicto_humano && p.revisado_en);
  decididas.sort((a, b) => (b.revisado_en ?? "").localeCompare(a.revisado_en ?? ""));
  return decididas[0] ?? null;
}
