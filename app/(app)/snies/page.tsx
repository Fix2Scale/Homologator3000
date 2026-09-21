import { Encabezado, Hoja } from "@/components/ui";
import { listarProgramasDeInstitucion } from "@/modules/snies/fuente";

export const revalidate = 86400;

export default async function Snies() {
  let programas: Awaited<ReturnType<typeof listarProgramasDeInstitucion>> = [];
  let error: string | null = null;
  try { programas = await listarProgramasDeInstitucion("1715"); } catch (e) { error = (e as Error).message; }
  const activos = programas.filter((p) => p.estado === "Activo").sort((a, b) => a.nombre.localeCompare(b.nombre));
  return (
    <>
      <Encabezado titulo="Registro SNIES" sub="Programas de la Fundación Universidad de América según el Ministerio de Educación, consultados en vivo. Es la fuente oficial para identificar instituciones y programas." volver={{ href: "/reglas", texto: "Reglas" }} />
      <Hoja relleno={false}>
        <div className="px-6 py-4 border-b border-[var(--regla)] flex justify-between text-sm"><span className="font-semibold">Código de institución 1715</span><span className="text-[var(--tinta-2)]">{activos.length} programas activos</span></div>
        {error ? <p className="p-6 text-sm text-[var(--sello-no)]">No se pudo consultar datos.gov.co ahora. Intenta más tarde. Detalle: {error}</p> : (
          <ul>{activos.map((p, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-6 py-3 border-t border-[var(--regla)] text-sm">
              <span className="flex-1 min-w-[200px] font-medium">{p.nombre}</span><span className="text-[var(--tinta-2)]">{p.nivel_formacion}</span><span className="text-[var(--tinta-2)]">{p.nbc}</span>
              <span className="mono text-[var(--tinta-2)]">{p.creditos ?? "—"} cr. · {p.periodos ?? "—"} per.</span>
            </li>))}</ul>
        )}
      </Hoja>
    </>
  );
}
