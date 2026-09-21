import { Titulo, Tarjeta } from "@/components/ui";
import { listarProgramasDeInstitucion, DATASETS } from "@/modules/snies/fuente";

export const revalidate = 86400;

export default async function Snies() {
  let programas: Awaited<ReturnType<typeof listarProgramasDeInstitucion>> = [];
  let error: string | null = null;
  try { programas = await listarProgramasDeInstitucion("1715"); } catch (e) { error = (e as Error).message; }
  const activos = programas.filter((p) => p.estado === "Activo");
  return (
    <>
      <Titulo sub={`Fuente oficial en vivo: datos.gov.co · instituciones ${DATASETS.instituciones} · programas ${DATASETS.programas}. Toda institución y programa se identifica por su código SNIES, nunca por nombre.`}>Catálogo SNIES</Titulo>
      <Tarjeta>
        <div className="px-5 py-4 border-b border-[var(--borde)] flex justify-between text-sm"><span className="font-medium">Fundación Universidad de América · código 1715</span><span className="text-[var(--texto-suave)]">{activos.length} programas activos · {programas.length} totales</span></div>
        {error ? <div className="p-5 text-sm text-[var(--error)]">No se pudo consultar datos.gov.co: {error}</div> : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-[var(--texto-suave)]"><tr><th className="px-5 py-2">Título</th><th>Nivel</th><th>NBC</th><th className="text-right">Créditos</th><th className="text-right">Periodos</th><th className="pr-5">Estado</th></tr></thead>
            <tbody>
              {programas.sort((a, b) => (a.estado === "Activo" ? -1 : 1) - (b.estado === "Activo" ? -1 : 1) || a.nombre.localeCompare(b.nombre)).map((p, i) => (
                <tr key={i} className={`border-t border-[var(--borde)] ${p.estado !== "Activo" ? "text-[var(--texto-suave)]" : ""}`}>
                  <td className="px-5 py-2">{p.nombre}</td><td>{p.nivel_formacion}</td><td>{p.nbc}</td>
                  <td className="text-right tabular-nums">{p.creditos ?? "—"}</td><td className="text-right tabular-nums">{p.periodos ?? "—"}</td><td className="pr-5">{p.estado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Tarjeta>
    </>
  );
}
