"use client";
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Anillo, Boton, SelloDecision, Hoja, Estado, type Sello } from "@/components/ui";
import { MapaPlan } from "@/components/mapa-plan";
import type { AsignaturaDemo } from "@/lib/demo";
import type { PropuestaVista } from "@/lib/datos/consultas";
import { decidirPropuesta, avanzarSolicitud, enviarResultado } from "@/lib/datos/acciones";
import { convertirNota, type EscalaNota } from "@/modules/homologacion/escala";
import { transicionar, responderResultado, eventoCambioDecision, type EstadoSolicitud, type Evento } from "@/modules/homologacion/flujo";
import { generarCSV, nombreArchivo, type FilaHomologacion } from "@/modules/exportadores/csv";
import { Check, X, FileText, RotateCcw, ArrowRight, Send, Download, MessageSquareWarning, ThumbsUp, Copy } from "lucide-react";

type DatosSolicitud = { aspirante: string; documento: string; institucionOrigen: string; codigoPrograma: string; versionPlan: string };
type Props = {
  equivalencias: PropuestaVista[]; asignaturas: AsignaturaDemo[]; umbrales: { automatico: number; revision: number };
  creditosPrograma: number; excluidas: string[]; escala: EscalaNota | undefined; solicitud: DatosSolicitud;
  /** demo: todo en memoria y la respuesta del estudiante se simula. supabase: cada paso se guarda. */
  modo: "demo" | "supabase"; solicitudId: string; estadoInicial: EstadoSolicitud; rondaInicial: number;
  apelacion?: { ids: string[]; motivo: string } | null;
};

function frase(e: PropuestaVista, u: Props["umbrales"]) {
  const d = e.destino.map((x) => x.nombre).join(" y ");
  if (e.cobertura >= u.automatico) return `Cubre el ${e.cobertura}% de lo que exige ${d}. La IA propone homologar.`;
  if (e.cobertura >= u.revision) return `Cubre el ${e.cobertura}% de ${d}. Es una zona gris: la decisión es tuya.`;
  return `Solo cubre el ${e.cobertura}% de ${d}. La IA propone no homologar.`;
}

const hoy = () => new Date().toISOString().slice(0, 10);
const textoAccion: Record<string, string> = {
  generar_resultado: "Resultado generado", enviar_resultado: "Resultado enviado al estudiante", aceptar: "El estudiante aceptó",
  apelar: "El estudiante apeló", reabrir_por_apelacion: "Caso reabierto para revisión", exportar: "CSV exportado para el ERP",
};

export function RevisionPropuestas({ equivalencias, asignaturas, umbrales, creditosPrograma, excluidas, escala, solicitud, modo, solicitudId, estadoInicial, rondaInicial, apelacion }: Props) {
  const [decisiones, setDecisiones] = useState<Record<string, Sello | undefined>>(() => Object.fromEntries(equivalencias.map((e) => [e.id, e.veredicto_humano])));
  const [estado, setEstado] = useState<EstadoSolicitud>(estadoInicial);
  const [ronda, setRonda] = useState(rondaInicial);
  const [apeladas, setApeladas] = useState<{ ids: string[]; motivo: string } | null>(apelacion ?? null);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [enlace, setEnlace] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const editable = estado === "en_revision" && !ocupado;
  const real = modo === "supabase";

  /** En modo real primero guarda en el servidor; si falla, no cambia la pantalla. */
  const guardar = (enServidor: () => Promise<{ ok: boolean; error?: string; enlace?: string }>, enPantalla: (r: { enlace?: string }) => void) => {
    if (!real) { enPantalla({}); return; }
    iniciar(async () => {
      const r = await enServidor();
      if (!r.ok) { setError(r.error ?? "No se pudo guardar."); return; }
      setError(null); enPantalla(r);
    });
  };
  const avanzar = (r: { estado: EstadoSolicitud; evento: Evento }) => { setEstado(r.estado); setEventos((ev) => [r.evento, ...ev]); };
  const decidir = (id: string, v?: Sello) => {
    if (!editable) return;
    const veredicto = v === "homologa" || v === "no_homologa" ? v : null;
    guardar(() => decidirPropuesta(id, veredicto), () => {
      if (v) setEventos((ev) => [eventoCambioDecision(id, decisiones[id], v, ronda), ...ev]);
      setDecisiones((d) => ({ ...d, [id]: v }));
    });
  };

  const nota = (e: PropuestaVista) => {
    const original = e.origen[0]?.nota ?? "";
    if (real) return e.nota_normalizada != null ? { texto: `${original} → ${e.nota_normalizada}`, valor: e.nota_normalizada } : { texto: `${original} (sin escala configurada)`, valor: undefined };
    if (!escala) return { texto: `sin escala para ${solicitud.institucionOrigen}`, valor: undefined };
    const c = convertirNota(original, escala);
    return c.ok ? { texto: `${original} → ${c.nota}`, valor: c.nota } : { texto: c.motivo, valor: undefined };
  };

  const { pendientes, homologadas, creditos } = useMemo(() => {
    const homologadas = equivalencias.filter((e) => decisiones[e.id] === "homologa");
    return { pendientes: equivalencias.filter((e) => !decisiones[e.id]).length, homologadas, creditos: homologadas.reduce((n, e) => n + e.destino.reduce((m, d) => m + d.creditos, 0), 0) };
  }, [decisiones, equivalencias]);
  const codigosHomologados = new Set(homologadas.flatMap((e) => e.destino.map((d) => d.codigo)));
  const codigosPendientes = new Set(equivalencias.filter((e) => !decisiones[e.id]).flatMap((e) => e.destino.map((d) => d.codigo)));
  const codigosRechazados = new Set(equivalencias.filter((e) => decisiones[e.id] === "no_homologa").flatMap((e) => e.destino.map((d) => d.codigo)));
  const orden = [...equivalencias].sort((a, b) => Number(Boolean(decisiones[a.id])) - Number(Boolean(decisiones[b.id])));

  // Demo: el estudiante apela la primera materia no homologada (en producción responde por su enlace).
  const simularApelacion = () => {
    const objetivo = equivalencias.find((e) => decisiones[e.id] === "no_homologa") ?? equivalencias[0];
    const motivo = `Cursé ${objetivo.origen[0].nombre.toLowerCase()} con más horas de las que se consideraron. Adjunto el contenido completo.`;
    avanzar(responderResultado(estado, { tipo: "apela", motivo, homologaciones: [objetivo.id] }));
    setApeladas({ ids: [objetivo.id], motivo });
  };
  const reabrir = () => guardar(() => avanzarSolicitud(solicitudId, "reabrir_por_apelacion"), () => {
    avanzar(transicionar(estado, "reabrir_por_apelacion", { detalle: { ronda: real ? ronda : ronda + 1 } }));
    // Con base de datos la ronda ya cuenta la apelación (1 + apelaciones); en demo se suma aquí.
    if (!real) setRonda((r) => r + 1);
    // La materia apelada vuelve a quedar sin decidir para que el revisor la reconsidere. No se recarga
    // la página: un refresh dentro de la transición la deja "ocupada" y se perderían los clics.
    setDecisiones((d) => ({ ...d, ...Object.fromEntries((apeladas?.ids ?? []).map((id) => [id, undefined])) }));
  });
  const generar = () => guardar(() => avanzarSolicitud(solicitudId, "generar_resultado"), () => avanzar(transicionar(estado, "generar_resultado", { detalle: { ronda, creditos } })));
  const enviar = () => guardar(() => enviarResultado(solicitudId, window.location.origin), (r) => { setEnlace(r.enlace ?? null); avanzar(transicionar(estado, "enviar_resultado", { detalle: { ronda } })); });
  const exportar = () => {
    if (real) {
      Object.assign(document.createElement("a"), { href: `/api/solicitudes/${solicitudId}/csv`, download: "" }).click();
      if (estado === "aceptada") guardar(() => avanzarSolicitud(solicitudId, "exportar"), () => avanzar(transicionar(estado, "exportar")));
      return;
    }
    const filas: FilaHomologacion[] = homologadas.flatMap((e) => e.destino.map((d) => ({
      documento_aspirante: solicitud.documento, nombre_aspirante: solicitud.aspirante, codigo_programa: solicitud.codigoPrograma,
      version_plan: solicitud.versionPlan, codigo_asignatura: d.codigo, nombre_asignatura: d.nombre, creditos: d.creditos,
      semestre: d.semestre, nota: nota(e).valor ?? 0, institucion_origen: solicitud.institucionOrigen,
      asignaturas_origen: e.origen.map((o) => o.nombre).join(" + "), fecha_decision: hoy(),
    })));
    const url = URL.createObjectURL(new Blob([generarCSV(filas)], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: nombreArchivo(solicitud.documento, hoy()) });
    a.click(); URL.revokeObjectURL(url);
    avanzar(transicionar(estado, "exportar", { detalle: { filas: filas.length } }));
  };

  return (
    <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
      <ol className="space-y-4 order-2 lg:order-1">
        {orden.map((e, i) => {
          const dec = decisiones[e.id];
          const apelada = apeladas?.ids.includes(e.id) && ronda > 1;
          const n = nota(e);
          return (
            <li key={e.id} className={`bg-[var(--hoja)] border rounded-[var(--radio)] transition-colors ${dec ? "border-[var(--regla)] opacity-90" : "border-[var(--acta)] shadow-[0_0_0_4px_var(--acta-2)]"}`} style={{ animationDelay: `${i * 40}ms` }}>
              <div className="p-5 md:p-6">
                {apelada && !dec && <p className="mb-4 text-sm rounded-lg bg-[var(--sello-rev-2)] text-[var(--sello-rev)] px-3 py-2"><strong>Apelada por el estudiante:</strong> {apeladas?.motivo}</p>}
                <div className="flex items-start gap-5">
                  <Anillo valor={e.cobertura} umbrales={umbrales} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] leading-snug">{frase(e, umbrales)}</p>
                    <div className="grid sm:grid-cols-2 gap-4 mt-4">
                      <div className="rounded-lg bg-[var(--hoja-2)] p-3">
                        <div className="text-[11px] uppercase tracking-wide text-[var(--tinta-3)] mb-1">Lo que trae el aspirante</div>
                        {e.origen.map((o) => <div key={o.nombre} className="text-sm leading-snug mb-1"><span className="font-medium">{o.nombre}</span><div className="mono text-xs text-[var(--tinta-2)]">{o.horas ? `${o.horas} h · ` : ""}nota {o.nota}</div></div>)}
                      </div>
                      <div className="rounded-lg border border-[var(--regla)] p-3">
                        <div className="text-[11px] uppercase tracking-wide text-[var(--tinta-3)] mb-1">Asignatura del plan</div>
                        {e.destino.map((d) => <div key={d.codigo} className="text-sm leading-snug mb-1"><span className="font-medium">{d.nombre}</span><div className="mono text-xs text-[var(--tinta-2)]">{d.codigo} · {d.creditos} créditos · {d.semestre}º semestre</div></div>)}
                      </div>
                    </div>
                    <details className="mt-3 text-sm"><summary className="cursor-pointer text-[var(--acta)] hover:underline">¿Por qué dice eso la IA?</summary><p className="mt-2 text-[var(--tinta-2)] leading-relaxed">{e.justificacion} <span className="mono text-xs">Confianza {(e.confianza * 100).toFixed(0)}%.</span></p></details>
                  </div>
                </div>
              </div>
              <div className="px-5 md:px-6 py-3 border-t border-[var(--regla)] flex flex-wrap items-center gap-3 bg-[var(--hoja-2)]/50 rounded-b-[var(--radio)]">
                {dec ? (
                  <>
                    <span className="text-sm text-[var(--tinta-2)]">Tu decisión:</span><SelloDecision v={dec} grande />
                    {dec === "homologa" && <span className="mono text-sm text-[var(--tinta-2)]" title="Conversión con la escala de la institución de origen">nota {n.texto}</span>}
                    {editable && <button onClick={() => decidir(e.id, undefined)} className="ml-auto text-sm text-[var(--acta)] inline-flex items-center gap-1 hover:underline"><RotateCcw size={14} /> Cambiar</button>}
                  </>
                ) : (
                  <>
                    <Boton variante="ok" disabled={!editable} onClick={() => decidir(e.id, "homologa")}><Check size={18} /> Homologar</Boton>
                    <Boton variante="no" disabled={!editable} onClick={() => decidir(e.id, "no_homologa")}><X size={18} /> No homologar</Boton>
                    <span className="text-sm text-[var(--tinta-3)] ml-auto">Puedes cambiarlo antes de enviar el resultado.</span>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <aside className="order-1 lg:order-2 lg:sticky lg:top-6 space-y-4">
        <Hoja>
          <div className="flex items-center justify-between text-sm text-[var(--tinta-2)]"><span>Avance{ronda > 1 ? ` · ronda ${ronda}` : ""}</span><Estado e={estado} /></div>
          <div className="display text-3xl font-semibold mt-1">{equivalencias.length - pendientes} <span className="text-lg text-[var(--tinta-3)] font-normal">de {equivalencias.length} decididas</span></div>
          <div className="h-2 rounded-full bg-[var(--hoja-2)] mt-3 overflow-hidden"><div className="h-full bg-[var(--acta)] transition-all" style={{ width: `${((equivalencias.length - pendientes) / equivalencias.length) * 100}%` }} /></div>
          <dl className="grid grid-cols-2 gap-3 mt-5 text-sm">
            <div><dt className="text-[var(--tinta-3)]">Créditos homologados</dt><dd className="display text-2xl font-semibold">{creditos}</dd></div>
            <div><dt className="text-[var(--tinta-3)]">Del programa</dt><dd className="display text-2xl font-semibold">{((creditos / creditosPrograma) * 100).toFixed(1)}%</dd></div>
          </dl>
          <div className="mt-5 space-y-2">
            {estado === "en_revision" && <>
              <Boton tam="lg" className="w-full" disabled={pendientes > 0 || ocupado} onClick={generar}><FileText size={18} /> Generar resultado</Boton>
              {pendientes > 0 && <p className="text-xs text-center text-[var(--tinta-3)]">Decide {pendientes === 1 ? "la propuesta que falta" : `las ${pendientes} propuestas que faltan`} para generar el resultado.</p>}
            </>}
            {estado === "aprobada" && <>
              <Boton tam="lg" className="w-full" disabled={ocupado} onClick={enviar}><Send size={18} /> Enviar al estudiante</Boton>
              {real && <a className="block text-sm text-center text-[var(--acta)] underline" href={`/api/solicitudes/${solicitudId}/resultado`} target="_blank">Ver el PDF del resultado</a>}
              <p className="text-xs text-center text-[var(--tinta-3)]">Se crea un enlace para que el estudiante vea el resultado y acepte o apele. Sin su aceptación el caso no se cierra.</p>
            </>}
            {estado === "resultado_enviado" && <>
              <p className="text-sm text-[var(--tinta-2)]">Esperando la respuesta del estudiante.</p>
              {enlace && <div className="rounded-lg bg-[var(--acta-2)] p-3 text-sm space-y-2">
                <div className="font-medium">Envíale este enlace al estudiante</div>
                <div className="mono text-xs break-all">{enlace}</div>
                <Boton variante="secundario" className="w-full" onClick={() => navigator.clipboard.writeText(enlace)}><Copy size={14} /> Copiar enlace</Boton>
                <p className="text-xs text-[var(--tinta-2)]">Vence en 30 días. Por seguridad no se vuelve a mostrar: cópialo ahora.</p>
              </div>}
              {real && <a className="block text-sm text-[var(--acta)] underline" href={`/api/solicitudes/${solicitudId}/resultado`} target="_blank">Ver el PDF del resultado</a>}
              {!real && <div className="rounded-lg border border-dashed border-[var(--regla)] p-3 space-y-2">
                <div className="text-[11px] uppercase tracking-wide text-[var(--tinta-3)]">Demo: simular la respuesta</div>
                <Boton variante="secundario" className="w-full" onClick={() => avanzar(responderResultado(estado, { tipo: "acepta" }))}><ThumbsUp size={16} /> Acepta</Boton>
                <Boton variante="secundario" className="w-full" onClick={simularApelacion}><MessageSquareWarning size={16} /> Apela una materia</Boton>
              </div>}
            </>}
            {estado === "apelada" && <>
              <p className="text-sm text-[var(--tinta-2)]">El estudiante apeló. La materia vuelve a tu cola con su motivo; el resto de decisiones se conserva.</p>
              <Boton tam="lg" className="w-full" disabled={ocupado} onClick={reabrir}><RotateCcw size={18} /> Revisar la apelación</Boton>
            </>}
            {estado === "aceptada" && <>
              <Boton tam="lg" className="w-full" onClick={exportar}><Download size={18} /> Descargar CSV para el ERP</Boton>
              <p className="text-xs text-center text-[var(--tinta-3)]">Un archivo con una fila por asignatura homologada, listo para cargar.</p>
            </>}
            {estado === "cerrada" && <>
              <p className="text-sm text-[var(--tinta-2)]">Caso cerrado. Pasa a Financiera para el recibo de matrícula.</p>
              {real && <a className="block text-sm text-[var(--acta)] underline" href={`/api/solicitudes/${solicitudId}/csv`}>Descargar el CSV otra vez</a>}
            </>}
            {error && <p className="text-sm text-[var(--sello-no)]">{error}</p>}
          </div>
        </Hoja>
        {eventos.length > 0 && (
          <Hoja>
            <div className="text-sm font-medium mb-3">Historial</div>
            <ol className="space-y-2 text-sm">
              {eventos.slice(0, 8).map((ev, i) => (
                <li key={i} className="flex gap-2"><span className="mono text-xs text-[var(--tinta-3)] shrink-0 pt-0.5">{ev.en.slice(11, 16)}</span>
                  <span>{ev.tipo === "decision" ? `Decisión: ${equivalencias.find((x) => x.id === ev.detalle.homologacion_id)?.destino[0].nombre ?? ""} → ${String(ev.detalle.despues).replace("_", " ")}` : textoAccion[String(ev.detalle.accion)] ?? String(ev.detalle.accion)}</span></li>
              ))}
            </ol>
          </Hoja>
        )}
        <Hoja>
          <div className="text-sm font-medium mb-3">Así queda el plan</div>
          <MapaPlan compacto asignaturas={asignaturas} leyenda={["homologada", "revisar", "rechazada", "excluida"]}
            colorDe={(a) => codigosHomologados.has(a.codigo) ? "homologada" : codigosPendientes.has(a.codigo) ? "revisar" : codigosRechazados.has(a.codigo) ? "rechazada" : excluidas.includes(a.codigo) ? "excluida" : "sin_syllabus"} />
        </Hoja>
        <Link href="/reglas" className="block text-sm text-[var(--acta)] hover:underline">Umbrales: homologar desde {umbrales.automatico}%, revisar desde {umbrales.revision}% <ArrowRight className="inline" size={14} /></Link>
      </aside>
    </div>
  );
}
