import Link from "next/link";
import { Titulo, Tarjeta, Estado, Boton } from "@/components/ui";
import { solicitudesDemo } from "@/lib/demo";
import { Plus } from "lucide-react";

export default function Solicitudes() {
  return (
    <>
      <Titulo sub="Documentos del aspirante en cualquier formato. El sistema los extrae, normaliza y vincula a la institución de origen en el SNIES."
        accion={<Boton><Plus size={16} /> Nueva solicitud</Boton>}>Solicitudes</Titulo>
      <Tarjeta>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-[var(--texto-suave)]"><tr><th className="px-5 py-3">Aspirante</th><th>Institución de origen</th><th>Programa destino</th><th>Tipo</th><th>Documentos</th><th>Estado</th><th>Creada</th></tr></thead>
          <tbody>
            {solicitudesDemo.map((s) => (
              <tr key={s.id} className="border-t border-[var(--borde)] hover:bg-[var(--fondo)]">
                <td className="px-5 py-3"><Link href={`/solicitudes/${s.id}`} className="font-medium hover:underline">{s.aspirante}</Link><div className="text-xs text-[var(--texto-suave)]">{s.documento}</div></td>
                <td className="py-3 max-w-xs"><div className="truncate">{s.institucion_origen}</div><div className="text-xs text-[var(--texto-suave)] truncate">{s.programa_origen}</div></td>
                <td className="py-3">{s.programa_destino}</td>
                <td className="py-3 capitalize">{s.tipo}</td>
                <td className="py-3 tabular-nums">{s.documentos.length}</td>
                <td className="py-3"><Estado e={s.estado} /></td>
                <td className="py-3 pr-5 text-[var(--texto-suave)] tabular-nums">{s.creada}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tarjeta>
    </>
  );
}
