"use client";
/**
 * Editores de Reglas para M4 (escala de notas por institución de origen) y M6 (checklist de documentos).
 * En modo demo guardan en memoria; con Supabase escriben en escala_nota y requisito_documento.
 */
import { useState, useTransition } from "react";
import { Boton } from "@/components/ui";
import { validarEscala, convertirNota, type EscalaNota, type ReglaRango, type ReglaLetra } from "@/modules/homologacion/escala";
import type { RequisitoDocumento, TipoSolicitud } from "@/modules/ingesta/checklist";
import { Trash2, Lock } from "lucide-react";

type Guardado = { ok: boolean; error?: string };

/** Botón de guardar con estado; en modo demo no hay a dónde guardar. */
function Guardar({ alGuardar }: { alGuardar?: () => Promise<Guardado> }) {
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();
  if (!alGuardar) return <p className="text-xs text-[var(--tinta-3)]">Modo demo: los cambios no se guardan.</p>;
  return (
    <div className="flex items-center gap-3">
      <Boton disabled={guardando} onClick={() => iniciar(async () => { const r = await alGuardar(); setMensaje(r.ok ? "Guardado." : r.error ?? "No se pudo guardar."); })}>{guardando ? "Guardando…" : "Guardar"}</Boton>
      {mensaje && <span className="text-sm text-[var(--tinta-2)]">{mensaje}</span>}
    </div>
  );
}

const celda = "w-full rounded-md border border-[var(--regla)] bg-[var(--hoja)] px-2 py-1.5 text-sm mono";

export function EditorEscalas({ iniciales, guardar }: { iniciales: EscalaNota[]; guardar?: (escalas: EscalaNota[]) => Promise<Guardado> }) {
  const [escalas, setEscalas] = useState(iniciales);
  const [elegida, setElegida] = useState(0);
  const [prueba, setPrueba] = useState("");
  const e = escalas[elegida];
  const cambiar = (nueva: EscalaNota) => setEscalas((xs) => xs.map((x, i) => (i === elegida ? nueva : x)));
  const problemas = e ? validarEscala(e) : [];
  const resultado = e && prueba.trim() ? convertirNota(prueba, e) : null;

  const agregar = (tipo: EscalaNota["tipo"]) => {
    const nombre = window.prompt("Nombre de la institución de origen");
    if (!nombre?.trim()) return;
    const nueva: EscalaNota = tipo === "rangos"
      ? { tipo, institucion: nombre.trim(), reglas: [{ desde: 0, hasta: 0, nota: 0 }] }
      : { tipo, institucion: nombre.trim(), reglas: [{ valor: "", nota: 0 }] };
    setEscalas((xs) => [...xs, nueva]);
    setElegida(escalas.length);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {escalas.map((x, i) => (
          <button key={x.institucion} onClick={() => setElegida(i)} className={`px-3 py-1.5 rounded-full text-sm border ${i === elegida ? "border-[var(--acta)] bg-[var(--acta-2)] text-[var(--acta)]" : "border-[var(--regla)]"}`}>{x.institucion.split(" (")[0]}</button>
        ))}
      </div>
      {e && (
        <>
          <p className="text-sm text-[var(--tinta-2)]">{e.institucion} califica {e.tipo === "rangos" ? "con números. Cada rango de origen se registra con una nota de 0 a 5." : "con letras. Cada letra se registra con una nota de 0 a 5."}</p>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-[var(--tinta-3)]"><tr>{e.tipo === "rangos" ? <><th className="pb-2">Desde</th><th className="pb-2">Hasta</th></> : <th className="pb-2">Letra</th>}<th className="pb-2">Se registra como</th><th /></tr></thead>
            <tbody>
              {e.tipo === "rangos"
                ? e.reglas.map((r, i) => {
                    const set = (k: keyof ReglaRango, v: string) => cambiar({ ...e, reglas: e.reglas.map((x, j) => (j === i ? { ...x, [k]: Number(v) } : x)) });
                    return <tr key={i}><td className="pr-2 py-1"><input aria-label="Desde" className={celda} type="number" step="any" value={r.desde} onChange={(ev) => set("desde", ev.target.value)} /></td><td className="pr-2 py-1"><input aria-label="Hasta" className={celda} type="number" step="any" value={r.hasta} onChange={(ev) => set("hasta", ev.target.value)} /></td><td className="pr-2 py-1"><input aria-label="Nota destino" className={celda} type="number" step="0.1" value={r.nota} onChange={(ev) => set("nota", ev.target.value)} /></td><td><button aria-label="Quitar fila" className="p-1.5 text-[var(--tinta-3)] hover:text-[var(--sello-no)]" onClick={() => cambiar({ ...e, reglas: e.reglas.filter((_, j) => j !== i) })}><Trash2 size={15} /></button></td></tr>;
                  })
                : e.reglas.map((r, i) => {
                    const set = (k: keyof ReglaLetra, v: string) => cambiar({ ...e, reglas: e.reglas.map((x, j) => (j === i ? { ...x, [k]: k === "nota" ? Number(v) : v } : x)) });
                    return <tr key={i}><td className="pr-2 py-1"><input aria-label="Letra" className={celda} value={r.valor} onChange={(ev) => set("valor", ev.target.value)} /></td><td className="pr-2 py-1"><input aria-label="Nota destino" className={celda} type="number" step="0.1" value={r.nota} onChange={(ev) => set("nota", ev.target.value)} /></td><td><button aria-label="Quitar fila" className="p-1.5 text-[var(--tinta-3)] hover:text-[var(--sello-no)]" onClick={() => cambiar({ ...e, reglas: e.reglas.filter((_, j) => j !== i) })}><Trash2 size={15} /></button></td></tr>;
                  })}
            </tbody>
          </table>
          <div className="flex flex-wrap gap-2">
            <Boton variante="secundario" onClick={() => cambiar(e.tipo === "rangos" ? { ...e, reglas: [...e.reglas, { desde: 0, hasta: 0, nota: 0 }] } : { ...e, reglas: [...e.reglas, { valor: "", nota: 0 }] })}>+ Fila</Boton>
          </div>
          {problemas.length > 0 && <ul className="text-sm text-[var(--sello-rev)] space-y-1">{problemas.map((p) => <li key={p.detalle}>• {p.detalle}</li>)}</ul>}
          <label className="block text-sm">
            <span className="text-[var(--tinta-2)]">Probar una nota de {e.institucion.split(" (")[0]}</span>
            <div className="flex gap-3 items-center mt-1">
              <input className={`${celda} max-w-[140px]`} placeholder={e.tipo === "rangos" ? "8,5" : "A"} value={prueba} onChange={(ev) => setPrueba(ev.target.value)} />
              {resultado && <span className={resultado.ok ? "mono" : "text-[var(--sello-rev)]"}>{resultado.ok ? `→ ${resultado.nota}` : resultado.motivo}</span>}
            </div>
          </label>
        </>
      )}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--regla)]">
        <Boton variante="secundario" onClick={() => agregar("rangos")}>+ Institución con números</Boton>
        <Boton variante="secundario" onClick={() => agregar("letras")}>+ Institución con letras</Boton>
      </div>
      <Guardar alGuardar={guardar ? () => guardar(escalas) : undefined} />
    </div>
  );
}

const nombresTipo: Record<TipoSolicitud, string> = { transferencia: "Traslado", programa: "Programa con título", asignatura: "Asignaturas sueltas" };

export function EditorChecklist({ iniciales, guardar }: { iniciales: Record<TipoSolicitud, RequisitoDocumento[]>; guardar?: (porTipo: Record<TipoSolicitud, RequisitoDocumento[]>) => Promise<Guardado> }) {
  const [porTipo, setPorTipo] = useState(iniciales);
  const [tipo, setTipo] = useState<TipoSolicitud>("transferencia");
  const lista = porTipo[tipo];
  const cambiar = (i: number, k: "obligatorio" | "bloqueante", v: boolean) => setPorTipo((p) => ({
    ...p,
    [tipo]: p[tipo].map((r, j) => {
      if (j !== i) return r;
      // Bloqueante implica obligatorio (misma regla que la restricción de la base de datos).
      if (k === "bloqueante") return { ...r, bloqueante: v, obligatorio: v ? true : r.obligatorio };
      return { ...r, obligatorio: v, bloqueante: v ? r.bloqueante : false };
    }),
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(nombresTipo) as TipoSolicitud[]).map((t) => (
          <button key={t} onClick={() => setTipo(t)} className={`px-3 py-1.5 rounded-full text-sm border ${t === tipo ? "border-[var(--acta)] bg-[var(--acta-2)] text-[var(--acta)]" : "border-[var(--regla)]"}`}>{nombresTipo[t]}</button>
        ))}
      </div>
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-[var(--tinta-3)]"><tr><th className="pb-2">Documento</th><th className="pb-2 text-center">Se pide</th><th className="pb-2 text-center">Bloqueante</th></tr></thead>
        <tbody>
          {lista.map((r, i) => (
            <tr key={r.tipo_documento} className="border-t border-[var(--regla)]">
              <td className="py-2.5 pr-3">{r.nombre}{r.bloqueante && <Lock size={12} className="inline ml-1.5 text-[var(--sello-no)]" />}</td>
              <td className="py-2.5 text-center"><input type="checkbox" aria-label={`${r.nombre}: se pide`} checked={r.obligatorio} onChange={(ev) => cambiar(i, "obligatorio", ev.target.checked)} /></td>
              <td className="py-2.5 text-center"><input type="checkbox" aria-label={`${r.nombre}: bloqueante`} checked={r.bloqueante} onChange={(ev) => cambiar(i, "bloqueante", ev.target.checked)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-[var(--tinta-2)]">Si falta un documento <strong>bloqueante</strong>, la solicitud no se puede analizar. Si falta uno que se pide pero no bloquea, el análisis sigue y la solicitud queda marcada como incompleta.</p>
      <Guardar alGuardar={guardar ? () => guardar(porTipo) : undefined} />
    </div>
  );
}
