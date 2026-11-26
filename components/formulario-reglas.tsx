"use client";
import { useActionState } from "react";
import { Hoja, Boton } from "@/components/ui";
import { guardarReglas } from "@/lib/datos/acciones";
import type { ReglasVista } from "@/lib/datos/consultas";

const input = "w-full rounded-lg border border-[var(--regla)] bg-[var(--hoja)] px-4 py-3 text-[15px] mono";
function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-sm font-medium mb-1">{etiqueta}</span>{ayuda && <span className="block text-sm text-[var(--tinta-2)] mb-2">{ayuda}</span>}{children}</label>;
}

/** Umbrales, créditos, notas e instrucciones para la IA (tabla regla_homologacion). */
export function FormularioReglas({ r, modo }: { r: ReglasVista; modo: "demo" | "supabase" }) {
  const [estado, enviar, guardando] = useActionState(guardarReglas, undefined);
  return (
    <form action={modo === "supabase" ? enviar : undefined} className="grid md:grid-cols-2 gap-6">
      <input type="hidden" name="id" value={r.id ?? ""} />
      <Hoja className="space-y-5">
        <h2 className="text-lg font-semibold">Cuándo proponer homologar</h2>
        <Campo etiqueta="Proponer homologar desde (%)" ayuda="Cobertura mínima de resultados de aprendizaje y contenidos."><input name="umbral_automatico" className={input} type="number" defaultValue={r.umbral_automatico} /></Campo>
        <Campo etiqueta="Pedir tu decisión desde (%)" ayuda="Zona gris. Por debajo de esto la IA propone rechazar."><input name="umbral_revision" className={input} type="number" defaultValue={r.umbral_revision} /></Campo>
        <Campo etiqueta="Tope de créditos homologables (% del programa)" ayuda="Deja vacío si el reglamento no fija tope."><input name="tope" className={input} type="number" placeholder="Sin tope" defaultValue={r.tope_porcentaje_creditos ?? ""} /></Campo>
      </Hoja>
      <Hoja className="space-y-5">
        <h2 className="text-lg font-semibold">Cómo contar créditos y notas</h2>
        <Campo etiqueta="Horas por crédito" ayuda="Créditos = (horas directas + independientes) ÷ este número."><input name="horas_por_credito" className={input} type="number" defaultValue={r.horas_por_credito} /></Campo>
        <Campo etiqueta="Nota mínima para reconocer (0 a 5)"><input name="nota_minima" className={input} type="number" step="0.1" defaultValue={r.nota_minima ?? ""} /></Campo>
        <Campo etiqueta="Semestre mínimo a considerar" ayuda="Solo para quien ya tiene un título (p. ej. tecnólogos): no se homologan ciencias básicas. No aplica a traslados."><input name="semestre_minimo" className={input} type="number" defaultValue={r.semestre_minimo ?? ""} /></Campo>
      </Hoja>
      <Hoja className="md:col-span-2 space-y-3">
        <h2 className="text-lg font-semibold">Instrucciones adicionales para la IA</h2>
        <p className="text-sm text-[var(--tinta-2)]">Escríbelo como se lo explicarías a un docente nuevo. Se aplica en cada análisis.</p>
        <textarea name="instrucciones" className="w-full rounded-lg border border-[var(--regla)] px-4 py-3 text-[15px] leading-relaxed" rows={4} defaultValue={r.instrucciones_adicionales ?? ""} />
        <div className="flex items-center gap-3">
          {modo === "supabase" ? <Boton type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar reglas"}</Boton> : <p className="text-xs text-[var(--tinta-3)]">Modo demo: los cambios no se guardan.</p>}
          {estado && <span className={`text-sm ${estado.ok ? "text-[var(--tinta-2)]" : "text-[var(--sello-no)]"}`}>{estado.ok ? "Guardado." : estado.error}</span>}
        </div>
      </Hoja>
    </form>
  );
}
