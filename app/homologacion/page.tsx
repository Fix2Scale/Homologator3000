import Link from "next/link";
import { Titulo, Tarjeta, Estado } from "@/components/ui";
import { solicitudesDemo } from "@/lib/demo";

export default function Homologaciones() {
  const listas = solicitudesDemo.filter((s) => s.estado === "en_revision" || s.estado === "analizando");
  return (
    <>
      <Titulo sub="Propuestas de la IA pendientes de decisión del director de departamento.">Revisión y actas</Titulo>
      <Tarjeta>
        {listas.map((s) => (
          <Link key={s.id} href={`/homologacion/${s.id}`} className="flex items-center justify-between px-5 py-4 border-t border-[var(--borde)] first:border-t-0 hover:bg-[var(--fondo)] text-sm">
            <div><div className="font-medium">{s.aspirante} · {s.programa_origen}</div><div className="text-[var(--texto-suave)]">{s.institucion_origen} → {s.programa_destino}</div></div>
            <Estado e={s.estado} />
          </Link>
        ))}
      </Tarjeta>
    </>
  );
}
