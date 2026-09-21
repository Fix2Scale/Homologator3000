import { Titulo, Tarjeta, Estado, Boton } from "@/components/ui";
import { programaDemo, asignaturasDemo } from "@/lib/demo";
import { Upload } from "lucide-react";

export default function Catalogo() {
  const porSemestre = Object.entries(Object.groupBy(asignaturasDemo, (a) => a.semestre)) as [string, typeof asignaturasDemo][];
  const total = asignaturasDemo.reduce((s, a) => s + a.creditos, 0);
  return (
    <>
      <Titulo sub={`${programaDemo.nombre} · SNIES ${programaDemo.snies.codigo_institucion} · ${programaDemo.snies.creditos} créditos · ${programaDemo.snies.periodos} semestres · Plan ${programaDemo.plan.version}`}
        accion={<Boton><Upload size={16} /> Cargar syllabus</Boton>}>
        Catálogo del programa
      </Titulo>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 text-sm">
        <Tarjeta className="p-4"><div className="text-[var(--texto-suave)]">Asignaturas</div><div className="text-xl font-semibold">{asignaturasDemo.length}</div></Tarjeta>
        <Tarjeta className="p-4"><div className="text-[var(--texto-suave)]">Créditos en plan</div><div className="text-xl font-semibold">{total} <span className="text-sm text-[var(--texto-suave)]">/ {programaDemo.snies.creditos} SNIES</span></div></Tarjeta>
        <Tarjeta className="p-4"><div className="text-[var(--texto-suave)]">Syllabus cargados</div><div className="text-xl font-semibold">{asignaturasDemo.filter((a) => a.syllabus === "cargado").length}</div></Tarjeta>
      </div>
      <div className="space-y-4">
        {porSemestre.map(([sem, lista]) => (
          <Tarjeta key={sem}>
            <div className="px-5 py-3 border-b border-[var(--borde)] flex justify-between text-sm">
              <span className="font-medium">Semestre {sem}</span>
              <span className="text-[var(--texto-suave)]">{lista.reduce((s, a) => s + a.creditos, 0)} créditos</span>
            </div>
            <table className="w-full text-sm">
              <tbody>
                {lista.map((a) => (
                  <tr key={a.codigo} className="border-t border-[var(--borde)] first:border-t-0">
                    <td className="px-5 py-2.5 w-20 tabular-nums text-[var(--texto-suave)]">{a.codigo}</td>
                    <td className="py-2.5">{a.nombre}</td>
                    <td className="py-2.5 w-24 text-right tabular-nums">{a.creditos} cr.</td>
                    <td className="py-2.5 w-36 text-right pr-5"><Estado e={a.syllabus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tarjeta>
        ))}
      </div>
    </>
  );
}
