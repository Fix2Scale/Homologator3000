import type { AsignaturaDemo } from "@/lib/demo";

/**
 * Firma visual: el plan de estudios como mapa. Una columna por semestre, un bloque por asignatura,
 * alto proporcional a los créditos. Se colorea por estado del syllabus o por decisión de homologación.
 */
export type ColorAsignatura = "homologada" | "revisar" | "rechazada" | "syllabus" | "sin_syllabus" | "excluida";

const colores: Record<ColorAsignatura, string> = {
  homologada: "var(--sello-ok)", revisar: "var(--sello-rev)", rechazada: "var(--sello-no-2)",
  syllabus: "var(--acta)", sin_syllabus: "var(--hoja-2)", excluida: "repeating-linear-gradient(45deg, var(--hoja-2) 0 4px, var(--regla) 4px 6px)",
};
const textos: Record<ColorAsignatura, string> = { homologada: "Homologada", revisar: "Por decidir", rechazada: "No homologada", syllabus: "Con syllabus", sin_syllabus: "Sin syllabus", excluida: "No homologable" };

export function MapaPlan({ asignaturas, colorDe, leyenda, compacto = false }: {
  asignaturas: AsignaturaDemo[]; colorDe: (a: AsignaturaDemo) => ColorAsignatura; leyenda: ColorAsignatura[]; compacto?: boolean;
}) {
  const semestres = Array.from(new Set(asignaturas.map((a) => a.semestre))).sort((a, b) => a - b);
  const escala = compacto ? 6 : 11; // px por crédito
  return (
    <div>
      <div className={`flex items-end pb-2 ${compacto ? "gap-1" : "gap-1.5 md:gap-2 overflow-x-auto"}`}>
        {semestres.map((s) => (
          <div key={s} className={`flex-1 flex flex-col-reverse gap-1 ${compacto ? "min-w-0" : "min-w-[40px]"}`}>
            <div className="text-center text-xs text-[var(--tinta-3)] mono mt-1">{s}º</div>
            {asignaturas.filter((a) => a.semestre === s).map((a) => {
              const c = colorDe(a);
              const claro = c === "sin_syllabus" || c === "rechazada" || c === "excluida";
              return (
                <div key={a.codigo} title={`${a.codigo} · ${a.nombre} · ${a.creditos} cr. · ${textos[c]}`}
                  className="rounded-[4px] px-1 overflow-hidden text-[10px] leading-none flex items-center transition-transform hover:scale-[1.03]"
                  style={{ height: Math.max(a.creditos * escala, compacto ? 5 : 14), background: colores[c], color: claro ? "var(--tinta-2)" : "#fff" }}>
                  {!compacto && a.creditos >= 2 && <span className="truncate mono">{a.codigo}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-[var(--tinta-2)]">
        {leyenda.map((l) => <span key={l} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px] border border-[var(--regla)]" style={{ background: colores[l] }} />{textos[l]}</span>)}
      </div>
    </div>
  );
}
