/**
 * Fuente oficial: datos.gov.co (Socrata). Verificado 21 sep 2026.
 *  - Instituciones: n5yy-8nav (361 IES)
 *  - Programas:     upr9-nkiz (27.005 programas). OJO: en este dataset las columnas
 *    codigoprograma/nombreprograma vienen corridas (traen el departamento); el nombre real
 *    del programa está en nombretituloobtenido.
 */
const BASE = "https://www.datos.gov.co/resource";
export const DATASETS = { instituciones: "n5yy-8nav", programas: "upr9-nkiz" } as const;

type Fila = Record<string, string | undefined>;

async function soql(dataset: string, params: Record<string, string>) {
  const url = new URL(`${BASE}/${dataset}.json`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const headers: Record<string, string> = {};
  if (process.env.SOCRATA_APP_TOKEN) headers["X-App-Token"] = process.env.SOCRATA_APP_TOKEN;
  const res = await fetch(url, { headers, next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`SNIES ${dataset}: ${res.status} ${res.statusText}`);
  return (await res.json()) as Fila[];
}

export async function listarInstituciones(limit = 1000, offset = 0) {
  const filas = await soql(DATASETS.instituciones, { $limit: String(limit), $offset: String(offset), $order: "c_digo_instituci_n" });
  return filas.map((f) => ({
    codigo: f.c_digo_instituci_n!,
    nombre: f.nombre_instituci_n!,
    nit: f.n_mero_identificaci_n,
    principal_seccional: f.principal_seccional,
    sector: f.sector,
    caracter_academico: f.car_cter_acad_mico,
    departamento: f.departamento_domicilio,
    municipio: f.municipio_domicilio,
    acreditada_alta_calidad: f.acreditada_alta_calidad === "SI",
    estado: f.estado,
    sitio_web: f.p_gina_web,
    fuente_actualizado_en: f.fecha_actualizacion,
  }));
}

export async function listarProgramasDeInstitucion(codigoInstitucion: string) {
  const filas = await soql(DATASETS.programas, { $where: `codigoinstitucion='${codigoInstitucion.replace(/'/g, "")}'`, $limit: "2000" });
  return filas.map((f) => ({
    institucion_codigo: f.codigoinstitucion!,
    codigo_snies: f.codigosniesdelprograma ?? f.codigo_snies ?? null,
    nombre: f.nombretituloobtenido ?? f.nombreprograma ?? "",
    nivel_academico: f.nombrenivelacademico,
    nivel_formacion: f.nombrenivelformacion,
    area_conocimiento: f.nombreareaconocimiento,
    nbc: f.nombrenbc,
    metodologia: f.nombremetodologia,
    creditos: f.cantidadcreditos && f.cantidadcreditos !== "NA" ? Number(f.cantidadcreditos) : null,
    periodos: f.cantidadperiodos ? Number(f.cantidadperiodos) : null,
    periodicidad: f.nombreperiodicidad,
    estado: f.nombreestadoprograma,
    tipo_acreditacion: f.nombretipoacreditacion,
    municipio: f.nombremunicipioprograma,
    raw: f,
  }));
}

export async function buscarInstituciones(texto: string) {
  const q = texto.toUpperCase().replace(/'/g, "");
  const filas = await soql(DATASETS.instituciones, { $where: `upper(nombre_instituci_n) like '%${q}%'`, $limit: "20" });
  return filas.map((f) => ({ codigo: f.c_digo_instituci_n!, nombre: f.nombre_instituci_n!, caracter: f.car_cter_acad_mico, sector: f.sector }));
}
