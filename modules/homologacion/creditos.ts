/**
 * M5 · Créditos a partir de horas: (horas directas + horas independientes) ÷ horas por crédito.
 * El divisor (48 en Colombia, Decreto 1330 de 2019) se lee de regla_homologacion.horas_por_credito.
 */

export type HorasUnidad = {
  horas_totales?: number | null;
  horas_docencia?: number | null;   // directas, con docente
  horas_autonomas?: number | null;  // independientes
  creditos?: number | null;         // si el documento de origen ya los declara
};

export type CalculoCreditos =
  | { ok: true; creditos: number; horas: number; origen: "horas" | "declarados"; detalle: string }
  | { ok: false; motivo: string };

/** Redondea a un decimal: 3,33 créditos se muestran como 3,3 y la decisión queda al director. */
const redondear = (n: number) => Math.round(n * 10) / 10;

export function creditosPorHoras(u: HorasUnidad, horasPorCredito = 48): CalculoCreditos {
  if (!(horasPorCredito > 0)) return { ok: false, motivo: "Las horas por crédito deben ser mayores que cero." };
  const desglose = (u.horas_docencia ?? 0) + (u.horas_autonomas ?? 0);
  const horas = desglose > 0 ? desglose : u.horas_totales ?? 0;
  if (horas > 0) {
    const creditos = redondear(horas / horasPorCredito);
    const detalle = desglose > 0
      ? `(${u.horas_docencia ?? 0} h directas + ${u.horas_autonomas ?? 0} h independientes) ÷ ${horasPorCredito} = ${creditos}`
      : `${horas} h ÷ ${horasPorCredito} = ${creditos}`;
    return { ok: true, creditos, horas, origen: "horas", detalle };
  }
  if (u.creditos && u.creditos > 0) {
    return { ok: true, creditos: u.creditos, horas: u.creditos * horasPorCredito, origen: "declarados", detalle: `${u.creditos} créditos declarados por la institución de origen` };
  }
  return { ok: false, motivo: "El documento no trae horas ni créditos: hay que pedirlos o ingresarlos a mano." };
}

/**
 * Compara la intensidad de lo que trae el aspirante (una o varias unidades) con la asignatura destino.
 * suficiente = las horas de origen cubren al menos las del destino.
 */
export function compararIntensidad(origen: HorasUnidad[], creditosDestino: number, horasPorCredito = 48) {
  const calculos = origen.map((u) => creditosPorHoras(u, horasPorCredito));
  const horasOrigen = calculos.reduce((s, c) => s + (c.ok ? c.horas : 0), 0);
  const horasDestino = creditosDestino * horasPorCredito;
  return {
    horasOrigen,
    horasDestino,
    creditosOrigen: redondear(horasOrigen / horasPorCredito),
    suficiente: horasOrigen >= horasDestino,
    sinDatos: calculos.filter((c) => !c.ok).length,
  };
}
