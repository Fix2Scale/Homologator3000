import { z } from "zod";

/**
 * Esquemas de salida estructurada para las llamadas a Claude. Se mantienen simples (campos
 * obligatorios con null cuando no hay dato, sin valores por defecto ni rangos) para que la
 * conversión a JSON Schema sea exacta. Los datos personales del aspirante NO se extraen.
 */

// M2 · Sábana de notas (certificado de calificaciones)
export const MateriaCursada = z.object({
  codigo: z.string().nullable().describe("Código de la materia en la institución de origen, si aparece"),
  nombre: z.string().describe("Nombre de la materia tal como aparece"),
  periodo: z.string().nullable().describe("Semestre o periodo en que se cursó, p. ej. 2023-1"),
  creditos: z.number().nullable(),
  horas: z.number().nullable().describe("Intensidad horaria total si el certificado la trae"),
  nota_original: z.string().describe("La nota exactamente como aparece, p. ej. '4,5', '8/10', 'A (Aprobado)'"),
  aprobada: z.boolean().nullable().describe("true si el certificado la marca aprobada; null si no lo dice"),
});
export const SabanaNotas = z.object({
  institucion: z.string().describe("Institución que expide el certificado"),
  programa: z.string().nullable(),
  escala_descrita: z.string().nullable().describe("Escala de calificación si el certificado la explica, p. ej. 'de 0 a 5, aprobatoria 3,0'"),
  materias: z.array(MateriaCursada),
  advertencias: z.array(z.string()).describe("Partes ilegibles, páginas faltantes, materias dudosas"),
});
export type SabanaNotas = z.infer<typeof SabanaNotas>;

// M2 · Contenidos programáticos: un PDF puede traer muchas materias
export const ContenidoMateria = z.object({
  codigo: z.string().nullable(),
  nombre: z.string(),
  creditos: z.number().nullable(),
  horas_docencia: z.number().nullable().describe("Horas de trabajo directo con docente en todo el periodo"),
  horas_autonomas: z.number().nullable().describe("Horas de trabajo independiente en todo el periodo"),
  horas_totales: z.number().nullable(),
  descripcion: z.string().nullable(),
  resultados_aprendizaje: z.array(z.string()).describe("Resultados de aprendizaje, competencias u objetivos"),
  contenidos: z.array(z.string()).describe("Temas, unidades o saberes"),
  criterios_evaluacion: z.array(z.string()),
});
export const ContenidosProgramaticos = z.object({
  institucion: z.string().nullable(),
  materias: z.array(ContenidoMateria),
  advertencias: z.array(z.string()),
});
export type ContenidosProgramaticos = z.infer<typeof ContenidosProgramaticos>;
export type ContenidoMateria = z.infer<typeof ContenidoMateria>;

// M1 · Preselección de candidatas del plan destino (barata, con Haiku)
export const Preseleccion = z.object({
  candidatas: z.array(z.object({ codigo: z.string(), razon: z.string() })).describe("Hasta 3 códigos del plan, de más a menos probable"),
});

// M1 · Juez: una evaluación por cada asignatura candidata
export const EvaluacionCandidata = z.object({
  codigo: z.string().describe("Código de la asignatura destino evaluada"),
  cobertura_ra: z.number().describe("0 a 100: % de resultados de aprendizaje del destino cubiertos por el origen"),
  cobertura_contenidos: z.number().describe("0 a 100"),
  cobertura_global: z.number().describe("0 a 100: la que se compara con los umbrales de la universidad"),
  veredicto: z.enum(["homologa", "parcial", "no_homologa"]),
  confianza: z.number().describe("0 a 1"),
  justificacion: z.string().describe("2 a 4 frases para el director, en español, citando lo concreto"),
  evidencia: z.array(z.object({ fragmento_externo: z.string(), fragmento_destino: z.string(), relacion: z.string() })),
  faltantes: z.array(z.string()).describe("Resultados o contenidos del destino que el origen no cubre"),
});
export const VeredictoJuez = z.object({ evaluaciones: z.array(EvaluacionCandidata) });
export type EvaluacionCandidata = z.infer<typeof EvaluacionCandidata>;
