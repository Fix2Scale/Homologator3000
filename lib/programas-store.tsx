"use client";
/**
 * Programas del tenant en el cliente (modo demo). En Fase 1 esto lee de la tabla `programa`.
 * Persiste en localStorage para que la demo sobreviva recargas.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { programaDemo } from "@/lib/demo";

export type Programa = {
  id: string;
  nombre: string;             // Ingeniería Química
  tituloSnies: string;        // INGENIERO QUIMICO
  codigoInterno: string;      // IQ
  creditos: number | null;
  periodos: number | null;
  nivel?: string;
  nbc?: string;
  planVersion: string;        // 2020-2
  conDatos: boolean;          // true sólo para el piloto con asignaturas cargadas
  creadoEn: string;
};

const BASE: Programa = {
  id: programaDemo.id, nombre: programaDemo.nombre, tituloSnies: programaDemo.snies.titulo, codigoInterno: "IQ",
  creditos: programaDemo.snies.creditos, periodos: programaDemo.snies.periodos, nbc: programaDemo.snies.nbc, nivel: "Universitaria",
  planVersion: programaDemo.plan.version, conDatos: true, creadoEn: "2026-09-15",
};

type Ctx = {
  programas: Programa[];
  activo: Programa;
  elegir: (id: string) => void;
  agregar: (p: Omit<Programa, "id" | "conDatos" | "creadoEn">) => Programa;
  quitar: (id: string) => void;
  listo: boolean;
};
const ProgramasCtx = createContext<Ctx | null>(null);
const LLAVE = "homologator.programas.v1";

/**
 * Con Supabase el layout pasa `iniciales` (programas reales del tenant) y no se usa localStorage.
 * Sin Supabase (modo demo) parte del programa piloto y guarda en localStorage los que se agreguen.
 */
export function ProgramasProvider({ children, iniciales }: { children: ReactNode; iniciales?: Programa[] }) {
  const base = iniciales?.[0] ?? BASE;
  const [programas, setProgramas] = useState<Programa[]>(iniciales?.length ? iniciales : [BASE]);
  const [activoId, setActivoId] = useState(base.id);
  const [listo, setListo] = useState(Boolean(iniciales));

  useEffect(() => {
    if (iniciales) return;
    try {
      const raw = localStorage.getItem(LLAVE);
      if (raw) {
        const g = JSON.parse(raw) as { programas: Programa[]; activoId: string };
        const extra = g.programas.filter((p) => p.id !== BASE.id);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hidratar desde localStorage solo es posible en el cliente
        setProgramas([BASE, ...extra]);
        if ([BASE, ...extra].some((p) => p.id === g.activoId)) setActivoId(g.activoId);
      }
    } catch {}
    setListo(true);
  }, [iniciales]);
  useEffect(() => {
    if (!listo || iniciales) return;
    try { localStorage.setItem(LLAVE, JSON.stringify({ programas, activoId })); } catch {}
  }, [programas, activoId, listo, iniciales]);

  const valor = useMemo<Ctx>(() => ({
    programas, listo,
    activo: programas.find((p) => p.id === activoId) ?? base,
    elegir: setActivoId,
    agregar: (p) => {
      const nuevo: Programa = { ...p, id: `prog-${Date.now().toString(36)}`, conDatos: false, creadoEn: new Date().toISOString().slice(0, 10) };
      setProgramas((l) => [...l, nuevo]); setActivoId(nuevo.id); return nuevo;
    },
    quitar: (id) => { if (id === base.id) return; setProgramas((l) => l.filter((p) => p.id !== id)); setActivoId(base.id); },
  }), [programas, activoId, listo, base]);

  return <ProgramasCtx.Provider value={valor}>{children}</ProgramasCtx.Provider>;
}

export function usePrograma() {
  const c = useContext(ProgramasCtx);
  if (!c) throw new Error("usePrograma fuera de ProgramasProvider");
  return c;
}

/** Convierte "INGENIERO QUIMICO" en "Ingeniería Química" de forma aproximada; el usuario puede corregirlo. */
export function nombreDesdeTitulo(titulo: string) {
  const t = titulo.toLowerCase();
  const reglas: [RegExp, string][] = [
    [/^ingeniero\(a\)? (de |en )?/, "Ingeniería "], [/^ingeniera (de |en )?/, "Ingeniería "], [/^ingeniero (de |en )?/, "Ingeniería "],
    [/^administrador\(a\)? de /, "Administración de "], [/^administrador de /, "Administración de "],
    [/^economista$/, "Economía"], [/^arquitecto$/, "Arquitectura"], [/^magister en /, "Maestría en "], [/^magíster en /, "Maestría en "],
    [/^especialista en /, "Especialización en "], [/^doctor en /, "Doctorado en "], [/^tecnologo en /, "Tecnología en "], [/^tecnólogo en /, "Tecnología en "],
  ];
  let r = t;
  for (const [re, rep] of reglas) if (re.test(r)) { r = r.replace(re, rep); break; }
  r = r.replace(/quimic/g, "químic").replace(/mecanic/g, "mecánic").replace(/petroleos/g, "petróleos").replace(/economic/g, "económic").replace(/electronic/g, "electrónic").replace(/logistic/g, "logístic");
  if (r.startsWith("ingeniería ")) r = r.replace(/(\p{L}+)ico\b/gu, "$1ica"); // ingeniero mecánico → ingeniería mecánica
  return r.replace(/(^|\s)(\p{L})/gu, (m, sp, ch) => sp + ch.toUpperCase()).replace(/ De | En | Y | Del | La | Los | Las /g, (m) => m.toLowerCase());
}
