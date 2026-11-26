/**
 * M3 · Exportación del resultado en archivo plano, listo para cargar al ERP del cliente.
 * Reemplaza la integración directa: cada IES define sus columnas (plantilla_exportacion) y lo carga
 * por la vía que ya tenga. Funciones puras; la descarga la arma la ruta o el componente.
 */

/** Una fila por asignatura destino homologada. */
export type FilaHomologacion = {
  documento_aspirante: string;
  nombre_aspirante: string;
  codigo_programa: string;
  version_plan: string;
  codigo_asignatura: string;
  nombre_asignatura: string;
  creditos: number;
  semestre: number;
  nota: number;
  institucion_origen: string;
  asignaturas_origen: string;   // nombres de lo que trajo, separados por " + "
  fecha_decision: string;       // AAAA-MM-DD
};

export type CampoExportable = keyof FilaHomologacion;
export type ColumnaPlantilla = { campo: CampoExportable; encabezado: string };
export type PlantillaExportacion = { nombre: string; separador: "," | ";" | "|" | "\t"; columnas: ColumnaPlantilla[] };

export const CAMPOS: Record<CampoExportable, string> = {
  documento_aspirante: "Documento del aspirante",
  nombre_aspirante: "Nombre del aspirante",
  codigo_programa: "Código del programa",
  version_plan: "Versión del plan",
  codigo_asignatura: "Código de la asignatura",
  nombre_asignatura: "Nombre de la asignatura",
  creditos: "Créditos",
  semestre: "Semestre",
  nota: "Nota",
  institucion_origen: "Institución de origen",
  asignaturas_origen: "Lo que trajo el aspirante",
  fecha_decision: "Fecha de decisión",
};

/** Plantilla por defecto: punto y coma porque Excel en español abre así los CSV sin preguntar. */
export const PLANTILLA_POR_DEFECTO: PlantillaExportacion = {
  nombre: "Genérica (Excel en español)",
  separador: ";",
  columnas: [
    { campo: "documento_aspirante", encabezado: "DOCUMENTO" },
    { campo: "codigo_programa", encabezado: "PROGRAMA" },
    { campo: "version_plan", encabezado: "PLAN" },
    { campo: "codigo_asignatura", encabezado: "COD_ASIGNATURA" },
    { campo: "nombre_asignatura", encabezado: "ASIGNATURA" },
    { campo: "creditos", encabezado: "CREDITOS" },
    { campo: "semestre", encabezado: "SEMESTRE" },
    { campo: "nota", encabezado: "NOTA" },
    { campo: "fecha_decision", encabezado: "FECHA" },
  ],
};

function celda(valor: unknown, separador: string, decimal: "." | ","): string {
  let texto = typeof valor === "number" ? String(valor).replace(".", decimal) : String(valor ?? "");
  // Evita que Excel interprete el contenido como fórmula (inyección CSV).
  if (typeof valor !== "number" && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  const necesitaComillas = texto.includes(separador) || /["\r\n]/.test(texto);
  return necesitaComillas ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export function generarCSV(filas: FilaHomologacion[], plantilla: PlantillaExportacion = PLANTILLA_POR_DEFECTO): string {
  if (plantilla.columnas.length === 0) throw new Error("La plantilla no tiene columnas.");
  // Con separador ";" el decimal va con coma (convención de Excel en español); con "," va con punto.
  const decimal = plantilla.separador === ";" ? "," : ".";
  const sep = plantilla.separador;
  const encabezado = plantilla.columnas.map((c) => celda(c.encabezado, sep, decimal)).join(sep);
  const cuerpo = filas.map((f) => plantilla.columnas.map((c) => celda(f[c.campo], sep, decimal)).join(sep));
  // BOM para que Excel lea bien las tildes; CRLF por compatibilidad con cargadores de ERP.
  return "﻿" + [encabezado, ...cuerpo].join("\r\n") + "\r\n";
}

export function nombreArchivo(documentoAspirante: string, fecha: string): string {
  const doc = documentoAspirante.replace(/[^0-9A-Za-z]/g, "") || "aspirante";
  return `homologacion_${doc}_${fecha}.csv`;
}
