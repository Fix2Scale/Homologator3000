import type { EscalaNota } from "@/modules/homologacion/escala";
import type { RequisitoDocumento, TipoSolicitud } from "@/modules/ingesta/checklist";

/**
 * Datos de ejemplo para modo demo (sin Supabase) tomados del caso real de los anexos:
 * SENA Tecnología en Química Aplicada a la Industria → Ingeniería Química FUA (FO-GAP-01, 11 ene 2023).
 * Nombres de aspirante anonimizados.
 */
export const tenantDemo = {
  id: "demo-fua",
  slug: "fua",
  nombre: "Fundación Universidad de América",
  institucion_codigo: "1715",
  branding: { color: "#0f3d6e", nombreCorto: "U. América" },
};

export const reglasDemo = {
  umbral_automatico: 90,
  umbral_revision: 70,
  tope_porcentaje_creditos: null as number | null,
  nota_minima: 3.0,
  horas_por_credito: 48,
  semestre_minimo: 6,
  asignaturas_excluidas: ["3657", "417", "3654"],
  instrucciones_adicionales:
    "Para programas tecnológicos del SENA comparar resultados de aprendizaje y criterios de evaluación de cada competencia contra los RA del syllabus. Reconocer la etapa productiva como práctica empresarial.",
};

// M4 · Escalas de notas por institución de origen (tabla escala_nota). La del SENA es la del caso real.
export const escalasDemo: EscalaNota[] = [
  { tipo: "letras", institucion: "SENA", reglas: [{ valor: "A", nota: 3.5 }, { valor: "D", nota: 0 }] },
  { tipo: "rangos", institucion: "Universidad Nacional de San Luis (Argentina)", reglas: [
    { desde: 1, hasta: 2, nota: 1 }, { desde: 3, hasta: 4, nota: 2 }, { desde: 5, hasta: 6, nota: 3 }, { desde: 7, hasta: 8, nota: 4 }, { desde: 9, hasta: 10, nota: 5 },
  ] },
];

// M6 · Documentos requeridos por tipo de solicitud (tabla requisito_documento). Bloqueante = sin él no se analiza.
export const requisitosDemo: Record<TipoSolicitud, RequisitoDocumento[]> = {
  transferencia: [
    { tipo_documento: "certificado_notas", nombre: "Certificado de calificaciones", descripcion: "Materias aprobadas hasta hoy con nota y créditos. No hace falta diploma: el estudiante no terminó allá.", obligatorio: true, bloqueante: true, orden: 1 },
    { tipo_documento: "plan_estudios", nombre: "Contenidos programáticos", descripcion: "Qué se enseñó en cada materia aprobada. Casi siempre la otra universidad los entrega en un solo PDF.", obligatorio: true, bloqueante: true, orden: 2 },
    { tipo_documento: "certificado_conducta", nombre: "Certificado de buena conducta", descripcion: "Lo pide el reglamento para admitir por traslado. Si falta, el análisis sigue y la solicitud queda marcada.", obligatorio: true, bloqueante: false, orden: 3 },
  ],
  programa: [
    { tipo_documento: "diploma", nombre: "Diploma o título", descripcion: "Prueba que terminó el programa. PDF o foto legible.", obligatorio: true, bloqueante: true, orden: 1 },
    { tipo_documento: "certificado_notas", nombre: "Certificado de calificaciones", descripcion: "Lista de materias o competencias aprobadas con su nota y horas. Es el documento más importante.", obligatorio: true, bloqueante: true, orden: 2 },
    { tipo_documento: "plan_estudios", nombre: "Contenidos programáticos", descripcion: "Qué se enseñó en cada materia. Puede ser un solo PDF del programa o varios archivos.", obligatorio: true, bloqueante: true, orden: 3 },
    { tipo_documento: "acta_grado", nombre: "Acta de grado", descripcion: "Opcional si el diploma ya tiene fecha y número de registro.", obligatorio: false, bloqueante: false, orden: 4 },
  ],
  asignatura: [
    { tipo_documento: "contenido_programatico", nombre: "Contenido de la asignatura", descripcion: "Temario, objetivos y bibliografía de la materia cursada.", obligatorio: true, bloqueante: true, orden: 1 },
    { tipo_documento: "certificado_notas", nombre: "Certificado de la nota", descripcion: "Si ya terminó la materia. Sin nota se puede analizar pero no registrar.", obligatorio: true, bloqueante: false, orden: 2 },
  ],
};

export const programaDemo = {
  id: "prog-iq",
  nombre: "Ingeniería Química",
  snies: { codigo_institucion: "1715", titulo: "INGENIERO QUIMICO", creditos: 175, periodos: 10, nbc: "Ingeniería química y afines" },
  plan: { id: "plan-iq-2020", version: "2020-2", vigente_desde: "2020-07-15" },
};

export type AsignaturaDemo = { codigo: string; nombre: string; creditos: number; semestre: number; syllabus: "cargado" | "pendiente" };
export const asignaturasDemo: AsignaturaDemo[] = [
  [1, "411", "Electiva Básica I", 1], [1, "316", "Química I", 4], [1, "412", "Taller de expresión oral y escrita", 2], [1, "229", "Física Mecánica", 3], [1, "119", "Introducción al análisis matemático", 4], [1, "703", "Lenguaje Gráfico", 2],
  [2, "317", "Química II", 3], [2, "318", "Química II Experimental", 1], [2, "230", "Termofluídos", 3], [2, "120", "Aplicaciones del cálculo", 3], [2, "413", "Electiva Básica II", 1], [2, "131", "Álgebra Lineal", 3], [2, "508", "Introducción a los Sistemas", 3],
  [3, "319", "Química Industrial Inorgánica", 3], [3, "320", "Química Industrial Inorgánica Experimental", 2], [3, "414", "Electiva Básica III", 1], [3, "122", "Análisis Vectorial", 3], [3, "231", "Electromagnetismo", 3], [3, "509", "Programación", 2],
  [4, "323", "Química Industrial Orgánica", 3], [4, "324", "Química Industrial Orgánica Experimental", 2], [4, "124", "Probabilidad y estadística", 3], [4, "123", "Ecuaciones Diferenciales", 4], [4, "232", "Óptica y Ondas", 3], [4, "322", "Termodinámica", 3],
  [5, "3670", "Electiva Profesional I", 3], [5, "3543", "Balance de masa y energía", 4], [5, "3635", "Corrosión", 2], [5, "325", "Fisicoquímica", 3], [5, "326", "Fisicoquímica Experimental", 1], [5, "3636", "Fenómenos de Transporte", 3], [5, "125", "Métodos Numéricos", 3],
  [6, "3644", "Microbiología Industrial", 3], [6, "415", "El Estado Colombiano y la Constitución", 1], [6, "3640", "Bioquímica", 3], [6, "3642", "Operaciones con Sólidos", 3], [6, "3444", "Ingeniería de Materiales", 3], [6, "3641", "Equilibrio de fases", 3], [6, "3445", "Mecánica de Fluidos", 3],
  [7, "416", "Metodología de la investigación", 2], [7, "3671", "Electiva Profesional II", 3], [7, "3544", "Transferencia de Calor I", 3], [7, "3645", "Cinética Química", 3], [7, "3677", "Bioprocesos", 2], [7, "3647", "Transferencia de Masa I", 3], [7, "3646", "Diseño de Experimentos", 2],
  [8, "3678", "Electiva Profesional III o Práctica Empresarial o Social", 3], [8, "3649", "Procesos Químicos", 3], [8, "3648", "Catálisis", 2], [8, "3650", "Transferencia de Masa II", 3], [8, "3461", "Transferencia de Calor II", 3], [8, "3360", "Ingeniería Financiera", 4], [8, "3466", "Legislación para Ingenieros", 1],
  [9, "3673", "Electiva Profesional IV", 3], [9, "417", "Ética profesional", 1], [9, "3346", "Instrumentación y Control de Procesos", 3], [9, "3652", "Diseño de Procesos", 3], [9, "3676", "Modelamiento y Simulación de Procesos Químicos", 3], [9, "3365", "Formulación y Evaluación de Proyectos", 3], [9, "3654", "Seminario de Proyecto de Grado", 3],
  [10, "3674", "Electiva Profesional V", 3], [10, "3675", "Electiva profesional VI", 3], [10, "3656", "Diseño de Plantas", 3], [10, "3657", "Trabajo de Grado", 7],
].map(([semestre, codigo, nombre, creditos]) => ({
  semestre: semestre as number, codigo: codigo as string, nombre: nombre as string, creditos: creditos as number,
  syllabus: codigo === "3346" ? "cargado" : "pendiente",
}));

export const solicitudesDemo = [
  {
    id: "sol-001", tipo: "programa" as const, aspirante: "C. R. Alfonso", documento: "CC ****4458",
    institucion_origen: "SENA — Centro de Gestión Industrial (Regional Distrito Capital)", programa_origen: "Tecnología en Química Aplicada a la Industria",
    programa_destino: "Ingeniería Química", estado: "en_revision" as const, creada: "2026-09-15",
    documentos: [
      { tipo: "diploma", nombre: "Anexo 4. Diploma SENA.pdf", estado: "extraido" },
      { tipo: "certificado_notas", nombre: "Anexo 5. Certificado competencias SENA.pdf", estado: "extraido" },
      { tipo: "plan_estudios", nombre: "Anexo 6. Diseño curricular Química Industrial.pdf", estado: "extraido" },
    ],
  },
  {
    id: "sol-002", tipo: "asignatura" as const, aspirante: "Aspirante internacional", documento: "PAS ****",
    institucion_origen: "Universidad Nacional de San Luis (Argentina)", programa_origen: "Ingeniería Química",
    programa_destino: "Ingeniería Química", estado: "analizando" as const, creada: "2026-09-18",
    documentos: [
      { tipo: "contenido_programatico", nombre: "Anexo 1. Dinámica y control de procesos.docx", estado: "extraido" },
    ],
  },
  {
    id: "sol-003", tipo: "transferencia" as const, aspirante: "Aspirante en traslado", documento: "CC ****",
    institucion_origen: "Universidad Nacional de Colombia", programa_origen: "Ingeniería Química (5 semestres cursados, sin título)",
    programa_destino: "Ingeniería Química", estado: "documentos_cargados" as const, creada: "2026-09-20",
    documentos: [
      { tipo: "certificado_notas", nombre: "certificado_notas.pdf", estado: "pendiente" },
      { tipo: "plan_estudios", nombre: "contenidos_programaticos.pdf", estado: "pendiente" },
    ],
  },
];

export type EquivalenciaDemo = {
  id: string;
  origen: { nombre: string; horas: number; creditos_equiv: string; nota: string }[];
  destino: { codigo: string; nombre: string; creditos: number; semestre: number }[];
  cobertura: number; veredicto_ia: "homologa" | "parcial" | "no_homologa"; confianza: number;
  justificacion: string; veredicto_humano?: "homologa" | "parcial" | "no_homologa"; nota_asignada?: number;
};

// Reconstruido del Anexo 7 (decisiones reales de la Dirección de Departamento) + candidatos descartados.
export const equivalenciasDemo: EquivalenciaDemo[] = [
  { id: "eq-1", origen: [{ nombre: "Apoyar actividades que conduzcan a la implementación de los sistemas de gestión", horas: 160, creditos_equiv: "3 (160 h)", nota: "4.5 A" }],
    destino: [{ codigo: "3670", nombre: "Electiva Profesional I", creditos: 3, semestre: 5 }], cobertura: 88, veredicto_ia: "parcial", confianza: 0.78,
    justificacion: "La competencia cubre sistemas de gestión (ISO 9001/14001) que el programa acepta como electiva profesional. No hay RA específicos que contrastar por ser electiva." },
  { id: "eq-2", origen: [{ nombre: "Aplicar procesos mediados por microorganismos de acuerdo con protocolos establecidos", horas: 160, creditos_equiv: "3 (160 h)", nota: "4.5 A" }],
    destino: [{ codigo: "3644", nombre: "Microbiología Industrial", creditos: 3, semestre: 6 }], cobertura: 93, veredicto_ia: "homologa", confianza: 0.91,
    justificacion: "Los RA de la competencia (cultivo, control y escalado de procesos microbianos) cubren los 4 RA del syllabus. Intensidad horaria equivalente a 3,3 créditos.", veredicto_humano: "homologa", nota_asignada: 3.5 },
  { id: "eq-3", origen: [{ nombre: "Supervisar y controlar variables de procesos químicos", horas: 400, creditos_equiv: "8 (400 h)", nota: "4.5 A" }, { nombre: "Supervisar plantas de procesos químicos según las variables del proceso", horas: 200, creditos_equiv: "4 (200 h)", nota: "4.5 A" }],
    destino: [{ codigo: "3642", nombre: "Operaciones con Sólidos", creditos: 3, semestre: 6 }], cobertura: 76, veredicto_ia: "parcial", confianza: 0.7,
    justificacion: "Cobertura de operaciones unitarias con sólidos (molienda, tamizado, mezclado) presente en los criterios de evaluación; no cubre diseño de equipos. Requiere criterio del director." },
  { id: "eq-4", origen: [{ nombre: "Resultados de aprendizaje etapa práctica (etapa productiva)", horas: 880, creditos_equiv: "18 (880 h)", nota: "4.5 A" }],
    destino: [{ codigo: "3678", nombre: "Electiva Profesional III o Práctica Empresarial o Social", creditos: 3, semestre: 8 }], cobertura: 95, veredicto_ia: "homologa", confianza: 0.94,
    justificacion: "Regla del tenant: la etapa productiva se reconoce como práctica empresarial. 880 h superan ampliamente las 144 h de la asignatura.", veredicto_humano: "homologa", nota_asignada: 3.5 },
  { id: "eq-5", origen: [{ nombre: "Supervisar plantas de procesos químicos", horas: 200, creditos_equiv: "4 (200 h)", nota: "4.5 A" }, { nombre: "Supervisar y controlar variables de procesos químicos", horas: 400, creditos_equiv: "8 (400 h)", nota: "4.5 A" }],
    destino: [{ codigo: "3649", nombre: "Procesos Químicos", creditos: 3, semestre: 8 }], cobertura: 91, veredicto_ia: "homologa", confianza: 0.86,
    justificacion: "Las dos competencias combinadas (600 h) cubren balance, control de variables y operación de planta que constituyen los RA 1-3 del syllabus.", veredicto_humano: "homologa", nota_asignada: 3.5 },
  { id: "eq-6", origen: [{ nombre: "Supervisar plantas de procesos químicos según las variables del proceso", horas: 200, creditos_equiv: "4 (200 h)", nota: "4.5 A" }],
    destino: [{ codigo: "3673", nombre: "Electiva Profesional IV", creditos: 3, semestre: 9 }], cobertura: 82, veredicto_ia: "parcial", confianza: 0.72,
    justificacion: "Horas remanentes de la competencia tras homologar Procesos Químicos. Aceptable como electiva profesional a criterio del programa." },
  { id: "eq-7", origen: [{ nombre: "Analizar muestras según procedimientos implementados por el laboratorio", horas: 560, creditos_equiv: "12 (560 h)", nota: "4.5 A" }],
    destino: [{ codigo: "316", nombre: "Química I", creditos: 4, semestre: 1 }], cobertura: 64, veredicto_ia: "no_homologa", confianza: 0.83,
    justificacion: "Excluida por regla del tenant (semestre mínimo 6). Además el syllabus exige fundamentos teóricos (estructura atómica, enlace) que la competencia no evalúa.", veredicto_humano: "no_homologa" },
  { id: "eq-8", origen: [{ nombre: "Supervisar y controlar variables de procesos químicos", horas: 400, creditos_equiv: "8 (400 h)", nota: "4.5 A" }],
    destino: [{ codigo: "3346", nombre: "Instrumentación y Control de Procesos", creditos: 3, semestre: 9 }], cobertura: 58, veredicto_ia: "no_homologa", confianza: 0.8,
    justificacion: "El syllabus 3346 exige PLC, lógica cableada y diseño de lazos de control (RA 1, RA 2); la competencia SENA se limita a supervisión operativa de variables. Cobertura insuficiente.", veredicto_humano: "no_homologa" },
];

export const resumenDemo = {
  creditos_programa: 175,
  creditos_homologados: 18,
  creditos_por_cursar: 157,
  porcentaje: 10.3,
  horas_docente_estimadas_manual: 4,
  horas_docente_estimadas_asistido: 1,
};
