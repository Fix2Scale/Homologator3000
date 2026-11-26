/**
 * M6 · Checklist de documentos requeridos, configurable por IES.
 * Entre 20 % y 30 % de los aspirantes llega con la documentación incompleta. Cada IES decide qué
 * documento es bloqueante (sin él no se analiza) y cuál solo deja la solicitud marcada como incompleta.
 */

export type TipoSolicitud = "programa" | "asignatura" | "transferencia";

export type RequisitoDocumento = {
  tipo_documento: string;
  nombre: string;
  descripcion?: string;
  obligatorio: boolean;
  bloqueante: boolean;
  orden?: number;
};

export type DocumentoCargado = { tipo: string; estado: string };

export type EstadoRequisito = RequisitoDocumento & {
  cargado: boolean;
  /** extraido / pendiente / error: el estado del documento si ya se subió */
  estadoDocumento?: string;
};

export type ResultadoChecklist = {
  requisitos: EstadoRequisito[];
  faltanBloqueantes: EstadoRequisito[];
  faltanObligatorios: EstadoRequisito[];   // no bloqueantes: se puede avanzar, queda marcada
  completa: boolean;
  puedeAnalizar: boolean;                  // sin bloqueantes faltantes y todo lo subido ya leído
  pendientesDeLectura: number;
};

export function evaluarChecklist(requisitos: RequisitoDocumento[], documentos: DocumentoCargado[]): ResultadoChecklist {
  const ordenados = [...requisitos].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  const estado: EstadoRequisito[] = ordenados.map((r) => {
    const doc = documentos.find((d) => d.tipo === r.tipo_documento);
    return { ...r, cargado: Boolean(doc), estadoDocumento: doc?.estado };
  });
  const faltanBloqueantes = estado.filter((r) => r.bloqueante && !r.cargado);
  const faltanObligatorios = estado.filter((r) => r.obligatorio && !r.bloqueante && !r.cargado);
  const pendientesDeLectura = documentos.filter((d) => d.estado !== "extraido").length;
  return {
    requisitos: estado,
    faltanBloqueantes,
    faltanObligatorios,
    completa: faltanBloqueantes.length === 0 && faltanObligatorios.length === 0,
    puedeAnalizar: faltanBloqueantes.length === 0 && pendientesDeLectura === 0 && documentos.length > 0,
    pendientesDeLectura,
  };
}

/** Lista para mostrar en lenguaje de persona: "el certificado de notas y el de buena conducta". */
export function enumerar(nombres: string[]): string {
  if (nombres.length <= 1) return nombres.join("");
  return `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`;
}
