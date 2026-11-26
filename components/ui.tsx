import type { ReactNode } from "react";
import Link from "next/link";

/* ---------- Encabezado de página ---------- */
export function Encabezado({ titulo, sub, volver, accion }: { titulo: ReactNode; sub?: ReactNode; volver?: { href: string; texto: string }; accion?: ReactNode }) {
  return (
    <header className="mb-8">
      {volver && <Link href={volver.href} className="text-sm text-[var(--tinta-2)] hover:text-[var(--acta)] inline-flex items-center gap-1 mb-3">← {volver.texto}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-[2rem] leading-tight font-semibold">{titulo}</h1>
          {sub && <p className="text-[15px] text-[var(--tinta-2)] mt-2 leading-relaxed">{sub}</p>}
        </div>
        {accion && <div className="flex gap-2 shrink-0">{accion}</div>}
      </div>
    </header>
  );
}

/* ---------- Superficies ---------- */
export function Hoja({ children, className = "", relleno = true }: { children: ReactNode; className?: string; relleno?: boolean }) {
  return <section className={`bg-[var(--hoja)] border border-[var(--regla)] rounded-[var(--radio)] ${relleno ? "p-6" : ""} ${className}`}>{children}</section>;
}

export function Ayuda({ children }: { children: ReactNode }) {
  return <p className="text-sm text-[var(--tinta-2)] leading-relaxed bg-[var(--hoja-2)] rounded-lg px-4 py-3 border border-[var(--regla)]">{children}</p>;
}

/* ---------- Botones: grandes, con verbo ---------- */
type BotonProps = { children: ReactNode; variante?: "primario" | "secundario" | "ok" | "no" | "fantasma"; tam?: "md" | "lg"; href?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>;
export function Boton({ children, variante = "primario", tam = "md", href, className = "", ...p }: BotonProps) {
  const base = `inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${tam === "lg" ? "px-5 py-3 text-base" : "px-4 py-2.5 text-sm"}`;
  const v = {
    primario: "bg-[var(--acta)] text-white hover:bg-[var(--acta-3)]",
    secundario: "bg-[var(--hoja)] border border-[var(--regla)] text-[var(--tinta)] hover:bg-[var(--hoja-2)]",
    ok: "bg-[var(--sello-ok)] text-white hover:brightness-95",
    no: "bg-[var(--hoja)] border border-[var(--sello-no)] text-[var(--sello-no)] hover:bg-[var(--sello-no-2)]",
    fantasma: "text-[var(--acta)] hover:bg-[var(--acta-2)]",
  }[variante];
  if (href) return <Link href={href} className={`${base} ${v} ${className}`}>{children}</Link>;
  return <button className={`${base} ${v} ${className}`} {...p}>{children}</button>;
}

/* ---------- Sellos de decisión ---------- */
const sellos = {
  homologa: { bg: "var(--sello-ok-2)", fg: "var(--sello-ok)", t: "Homologa" },
  parcial: { bg: "var(--sello-rev-2)", fg: "var(--sello-rev)", t: "Revisar" },
  no_homologa: { bg: "var(--sello-no-2)", fg: "var(--sello-no)", t: "No homologa" },
} as const;
export type Sello = keyof typeof sellos;
export function SelloDecision({ v, grande = false }: { v: Sello; grande?: boolean }) {
  const e = sellos[v];
  return <span className={`inline-flex items-center rounded-full font-medium ${grande ? "px-3 py-1 text-sm" : "px-2.5 py-0.5 text-xs"}`} style={{ background: e.bg, color: e.fg }}>{e.t}</span>;
}

/* ---------- Estados en lenguaje de persona ---------- */
export const textoEstado: Record<string, { t: string; tono: "neutro" | "ok" | "rev" | "acta" }> = {
  borrador: { t: "Sin documentos", tono: "neutro" },
  documentos_cargados: { t: "Lista para analizar", tono: "acta" },
  analizando: { t: "Analizando…", tono: "acta" },
  en_revision: { t: "Esperando tu decisión", tono: "rev" },
  aprobada: { t: "Resultado generado", tono: "acta" },
  resultado_enviado: { t: "Esperando al estudiante", tono: "rev" },
  aceptada: { t: "Aceptada", tono: "ok" },
  apelada: { t: "Apelada", tono: "rev" },
  rechazada: { t: "Rechazada", tono: "neutro" },
  cerrada: { t: "Cerrada", tono: "ok" },
  extraido: { t: "Leído", tono: "ok" },
  error: { t: "Error", tono: "rev" },
  pendiente: { t: "Falta", tono: "rev" },
  cargado: { t: "Cargado", tono: "ok" },
};
export function Estado({ e }: { e: string }) {
  const x = textoEstado[e] ?? { t: e, tono: "neutro" as const };
  const estilo = { neutro: ["var(--hoja-2)", "var(--tinta-2)"], ok: ["var(--sello-ok-2)", "var(--sello-ok)"], rev: ["var(--sello-rev-2)", "var(--sello-rev)"], acta: ["var(--acta-2)", "var(--acta)"] }[x.tono];
  return <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium" style={{ background: estilo[0], color: estilo[1] }}>{x.t}</span>;
}

/* ---------- Anillo de cobertura ---------- */
export function Anillo({ valor, umbrales, tam = 72 }: { valor: number; umbrales: { automatico: number; revision: number }; tam?: number }) {
  const color = valor >= umbrales.automatico ? "var(--sello-ok)" : valor >= umbrales.revision ? "var(--sello-rev)" : "var(--sello-no)";
  const r = (tam - 8) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: tam, height: tam }} role="img" aria-label={`Cobertura ${valor} por ciento`}>
      <svg width={tam} height={tam} className="-rotate-90">
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="var(--hoja-2)" strokeWidth={8} />
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeDasharray={`${(valor / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center mono font-medium" style={{ fontSize: tam / 4.2 }}>{valor}%</div>
    </div>
  );
}

/* ---------- Paso a paso (solo donde hay secuencia real) ---------- */
export function Pasos({ pasos, actual }: { pasos: string[]; actual: number }) {
  return (
    <ol className="flex items-center gap-2 text-sm mb-8 flex-wrap" aria-label="Progreso">
      {pasos.map((p, i) => {
        const hecho = i < actual, activo = i === actual;
        return (
          <li key={p} className="flex items-center gap-2">
            <span className={`h-7 w-7 rounded-full grid place-items-center text-xs font-semibold ${hecho ? "bg-[var(--sello-ok)] text-white" : activo ? "bg-[var(--acta)] text-white" : "bg-[var(--hoja-2)] text-[var(--tinta-3)]"}`}>{hecho ? "✓" : i + 1}</span>
            <span className={activo ? "font-medium" : hecho ? "text-[var(--tinta-2)]" : "text-[var(--tinta-3)]"}>{p}</span>
            {i < pasos.length - 1 && <span className="w-8 h-px bg-[var(--regla)] mx-1" />}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Vacío con instrucción ---------- */
export function Vacio({ titulo, texto, accion }: { titulo: string; texto: string; accion?: ReactNode }) {
  return (
    <div className="text-center py-14 px-6">
      <h3 className="text-lg font-semibold mb-1">{titulo}</h3>
      <p className="text-sm text-[var(--tinta-2)] max-w-md mx-auto mb-5">{texto}</p>
      {accion}
    </div>
  );
}
