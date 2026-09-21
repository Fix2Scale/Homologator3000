import { z } from "zod";

/**
 * Esquema canónico al que se normaliza CUALQUIER unidad académica:
 * un syllabus de la FUA, una competencia del SENA, una materia de una universidad extranjera,
 * un curso de educación continuada. Es lo que hace comparables cosas de origen distinto.
 */
export const ResultadoAprendizaje = z.object({
  codigo: z.string().optional(),
  texto: z.string(),
  nivel_taxonomico: z
    .enum(["recordar", "comprender", "aplicar", "analizar", "evaluar", "crear"])
    .optional(),
});

export const UnidadAcademicaCanonica = z.object({
  institucion: z.string().describe("Nombre de la institución de origen"),
  institucion_snies: z.string().optional(),
  programa: z.string().optional(),
  codigo: z.string().optional(),
  nombre: z.string(),
  tipo: z.enum(["asignatura", "competencia", "curso", "modulo", "practica"]).default("asignatura"),
  nivel: z.enum(["tecnico", "tecnologico", "universitario", "posgrado", "no_formal", "desconocido"]).default("desconocido"),
  semestre: z.number().int().optional(),
  creditos: z.number().optional(),
  horas_totales: z.number().optional(),
  horas_docencia: z.number().optional(),
  horas_autonomas: z.number().optional(),
  descripcion: z.string().optional(),
  prerrequisitos: z.array(z.string()).default([]),
  resultados_aprendizaje: z.array(ResultadoAprendizaje).default([]),
  contenidos: z.array(z.string()).default([]).describe("Temas, saberes, unidades temáticas"),
  criterios_evaluacion: z.array(z.string()).default([]),
  bibliografia: z.array(z.string()).default([]),
  calificacion: z
    .object({ original: z.string(), escala: z.string().optional(), normalizada_0_5: z.number().optional(), aprobada: z.boolean().optional() })
    .optional(),
  advertencias: z.array(z.string()).default([]).describe("Ruido detectado: texto de otra institución pegado, secciones vacías, etc."),
});
export type UnidadAcademicaCanonica = z.infer<typeof UnidadAcademicaCanonica>;

export const VeredictoJuez = z.object({
  cobertura_ra: z.number().min(0).max(100),
  cobertura_contenidos: z.number().min(0).max(100),
  cobertura_global: z.number().min(0).max(100),
  comparacion_creditos: z.string(),
  veredicto: z.enum(["homologa", "parcial", "no_homologa"]),
  confianza: z.number().min(0).max(1),
  justificacion: z.string(),
  evidencia: z.array(
    z.object({ fragmento_externo: z.string(), fragmento_destino: z.string(), relacion: z.string() })
  ),
  faltantes: z.array(z.string()).describe("RA o contenidos del destino que el origen no cubre"),
});
export type VeredictoJuez = z.infer<typeof VeredictoJuez>;
