import type { ReactNode } from "react";

export function Titulo({ children, sub, accion }: { children: ReactNode; sub?: ReactNode; accion?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
        {sub && <p className="text-sm text-[var(--texto-suave)] mt-1">{sub}</p>}
      </div>
      {accion}
    </div>
  );
}

export function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-[var(--superficie)] border border-[var(--borde)] rounded-xl ${className}`}>{children}</div>;
}

export function Metrica({ etiqueta, valor, detalle }: { etiqueta: string; valor: ReactNode; detalle?: string }) {
  return (
    <Tarjeta className="p-5">
      <div className="text-xs uppercase tracking-wide text-[var(--texto-suave)]">{etiqueta}</div>
      <div className="text-3xl font-semibold mt-1">{valor}</div>
      {detalle && <div className="text-xs text-[var(--texto-suave)] mt-1">{detalle}</div>}
    </Tarjeta>
  );
}

const estilosVeredicto = {
  homologa: { bg: "var(--ok-suave)", fg: "var(--ok)", t: "Homologa" },
  parcial: { bg: "var(--alerta-suave)", fg: "var(--alerta)", t: "Revisión" },
  no_homologa: { bg: "var(--error-suave)", fg: "var(--error)", t: "No homologa" },
} as const;

export function Veredicto({ v }: { v: keyof typeof estilosVeredicto }) {
  const e = estilosVeredicto[v];
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: e.bg, color: e.fg }}>{e.t}</span>;
}

const estilosEstado: Record<string, string> = {
  borrador: "Borrador", documentos_cargados: "Documentos cargados", analizando: "Analizando", en_revision: "En revisión",
  aprobada: "Aprobada", rechazada: "Rechazada", cerrada: "Cerrada", extraido: "Extraído", pendiente: "Pendiente", cargado: "Cargado",
};
export function Estado({ e }: { e: string }) {
  return <span className="inline-flex px-2 py-0.5 rounded-full text-xs bg-[var(--fondo)] border border-[var(--borde)] text-[var(--texto-suave)]">{estilosEstado[e] ?? e}</span>;
}

export function Cobertura({ valor, umbrales }: { valor: number; umbrales: { automatico: number; revision: number } }) {
  const color = valor >= umbrales.automatico ? "var(--ok)" : valor >= umbrales.revision ? "var(--alerta)" : "var(--error)";
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="flex-1 h-2 rounded-full bg-[var(--fondo)] overflow-hidden"><div className="h-full" style={{ width: `${valor}%`, background: color }} /></div>
      <span className="text-sm tabular-nums w-10 text-right">{valor}%</span>
    </div>
  );
}

export function Boton({ children, variante = "primario", ...p }: { children: ReactNode; variante?: "primario" | "secundario" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const base = "inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium";
  const v = variante === "primario" ? "bg-[var(--marca)] text-white hover:opacity-90" : "border border-[var(--borde)] bg-[var(--superficie)] hover:bg-[var(--fondo)]";
  return <button className={`${base} ${v}`} {...p}>{children}</button>;
}
