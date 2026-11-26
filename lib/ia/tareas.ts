import "server-only";
import { llamarConEsquema, MODELOS, type Adjunto } from "@/lib/ia/cliente";
import { SabanaNotas, ContenidosProgramaticos, Preseleccion, VeredictoJuez, type ContenidoMateria } from "@/lib/ia/esquemas";
import type { Uso } from "@/modules/homologacion/costo";

type Consumo = (paso: string) => (uso: Uso) => Promise<void> | void;

const SISTEMA_EXTRACCION = `Eres un auxiliar de registro académico en una universidad colombiana. Transcribes documentos académicos de otras instituciones a datos estructurados para un proceso de homologación.

Reglas:
- Transcribe; no interpretes ni completes. Si un dato no aparece, usa null.
- Copia nombres de materias y notas exactamente como aparecen (respeta coma decimal, letras y paréntesis).
- No extraigas datos personales del estudiante (nombre, documento, dirección): no se necesitan.
- Si algo es ilegible o dudoso, dilo en "advertencias" en vez de adivinar.`;

export async function extraerSabana(adjunto: Adjunto, consumo: Consumo) {
  return llamarConEsquema({
    modelo: MODELOS.extraerNotas,
    sistema: SISTEMA_EXTRACCION,
    adjuntos: [adjunto],
    instruccion: "Este es un certificado de calificaciones (sábana de notas). Extrae cada materia cursada con su nota. Incluye también las reprobadas y márcalas aprobada=false si el certificado lo indica.",
    esquema: SabanaNotas,
    esfuerzo: "medium",
    maxTokens: 20000,
    alConsumir: consumo("extraer_notas"),
  });
}

export async function extraerContenidos(adjunto: Adjunto, consumo: Consumo) {
  return llamarConEsquema({
    modelo: MODELOS.extraerContenidos,
    sistema: SISTEMA_EXTRACCION,
    adjuntos: [adjunto],
    instruccion: "Este documento trae el contenido programático de una o varias materias. Extrae cada materia con sus horas (directas e independientes si las separa), créditos, resultados de aprendizaje o competencias, contenidos y criterios de evaluación. Si las horas vienen por semana, multiplícalas por las semanas del periodo solo si el documento dice cuántas son; si no, déjalas en null y avísalo en advertencias.",
    esquema: ContenidosProgramaticos,
    esfuerzo: "low",
    maxTokens: 20000,
    alConsumir: consumo("extraer_contenido"),
  });
}

export type AsignaturaPlan = {
  codigo: string; nombre: string; creditos: number; semestre: number | null;
  /** UnidadAcademicaCanonica del syllabus si está cargado */
  syllabus?: unknown;
};

const resumirOrigen = (m: Partial<ContenidoMateria> & { nombre: string }) =>
  JSON.stringify({ nombre: m.nombre, creditos: m.creditos ?? null, horas_docencia: m.horas_docencia ?? null, horas_autonomas: m.horas_autonomas ?? null, horas_totales: m.horas_totales ?? null, resultados_aprendizaje: m.resultados_aprendizaje ?? [], contenidos: m.contenidos ?? [] });

/** Elige hasta 3 asignaturas del plan que podrían equivaler a la materia de origen. */
export async function preseleccionar(origen: Partial<ContenidoMateria> & { nombre: string }, plan: AsignaturaPlan[], consumo: Consumo) {
  const listado = plan.map((a) => `${a.codigo} | ${a.nombre} | ${a.creditos} cr | sem ${a.semestre ?? "?"}`).join("\n");
  const r = await llamarConEsquema({
    modelo: MODELOS.preseleccion,
    sistema: "Eres un director de programa que preselecciona asignaturas candidatas para homologar. Respondes solo con códigos que existen en el plan dado.",
    adjuntos: [{ tipo: "texto", titulo: "Plan de estudios destino (código | nombre | créditos | semestre)", texto: listado }],
    instruccion: `Materia que trae el aspirante:\n${resumirOrigen(origen)}\n\nDevuelve hasta 3 asignaturas del plan cuyo contenido podría equivaler, de más a menos probable. Si ninguna se parece, devuelve una lista vacía.`,
    esquema: Preseleccion,
    esfuerzo: "low",
    maxTokens: 2000,
    alConsumir: consumo("preseleccion"),
  });
  const validos = new Set(plan.map((a) => a.codigo));
  return r.candidatas.filter((c) => validos.has(c.codigo)).slice(0, 3);
}

export type ReglasJuez = { umbral_automatico: number; umbral_revision: number; horas_por_credito: number; instrucciones_adicionales: string | null };

/** El juez compara la materia de origen con cada candidata y propone; nunca decide. */
export async function juzgar(origen: Partial<ContenidoMateria> & { nombre: string; nota_original?: string }, candidatas: AsignaturaPlan[], reglas: ReglasJuez, consumo: Consumo) {
  const sistema = `Eres el apoyo de un director de departamento que decide homologaciones académicas en Colombia. Comparas lo que un aspirante cursó en otra institución con asignaturas del plan destino y propones; la decisión es del director.

Criterios:
- Compara resultados de aprendizaje y contenidos del destino contra lo que trae el origen. La cobertura global es el % de lo que exige el destino que el origen demuestra.
- Un crédito equivale a ${reglas.horas_por_credito} horas (directas + independientes). Si el origen tiene claramente menos horas que el destino, dilo en la justificación.
- Veredicto: "homologa" si la cobertura global es de ${reglas.umbral_automatico}% o más; "parcial" entre ${reglas.umbral_revision}% y ${reglas.umbral_automatico}%; "no_homologa" por debajo.
- Si el destino no tiene syllabus cargado, compara solo por nombre y créditos, baja la confianza y dilo.
- La justificación es para el director: concreta, en español, sin relleno.${reglas.instrucciones_adicionales ? `\n\nInstrucciones de la universidad:\n${reglas.instrucciones_adicionales}` : ""}`;
  const r = await llamarConEsquema({
    modelo: MODELOS.juez,
    sistema,
    adjuntos: candidatas.map((a) => ({ tipo: "texto" as const, titulo: `Asignatura destino ${a.codigo}`, texto: JSON.stringify({ codigo: a.codigo, nombre: a.nombre, creditos: a.creditos, semestre: a.semestre, syllabus: a.syllabus ?? "sin syllabus cargado" }) })),
    instruccion: `Materia de origen:\n${resumirOrigen(origen)}\n\nEvalúa la materia de origen contra cada una de las ${candidatas.length} asignaturas destino adjuntas (una evaluación por asignatura, con su código).`,
    esquema: VeredictoJuez,
    esfuerzo: "medium",
    maxTokens: 8000,
    alConsumir: consumo("juez"),
  });
  return r.evaluaciones;
}
