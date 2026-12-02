import { notFound } from "next/navigation";
import { adminConfigurado, crearClienteAdmin } from "@/lib/supabase/admin";
import { cargarResultado, hashToken } from "@/lib/datos/resultado";
import { FormularioRespuesta } from "./formulario";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tu resultado de homologación", robots: { index: false } };

/** Página pública del estudiante: ve su resultado, descarga el PDF y acepta o apela. */
export default async function PaginaRespuesta({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!adminConfigurado()) notFound();
  const db = crearClienteAdmin();
  const { data: r } = await db.from("respuesta_estudiante").select("solicitud_id, ronda, expira_en, respuesta, respondido_en").eq("token_hash", hashToken(token)).maybeSingle();
  if (!r) notFound();
  const resultado = await cargarResultado(db, r.solicitud_id);
  if (!resultado) notFound();
  const vencido = new Date(r.expira_en) < new Date();
  const homologadas = resultado.lineas.filter((l) => l.decision === "homologa");
  const noHomologadas = resultado.lineas.filter((l) => l.decision !== "homologa");

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo guardado como data URL en la marca de la universidad */}
        {resultado.logo && <img src={resultado.logo} alt="" className="h-10 w-10 rounded-lg object-contain" />}
        <p className="text-sm text-[var(--tinta-2)]">{resultado.universidad}</p>
      </div>
      <h1 className="text-[2rem] leading-tight font-semibold mt-1">Tu resultado de homologación</h1>
      <p className="text-[15px] text-[var(--tinta-2)] mt-2">{resultado.solicitud.aspirante}: de {resultado.solicitud.institucion} a {resultado.solicitud.programa}.</p>

      <section className="mt-8 bg-[var(--hoja)] border border-[var(--regla)] rounded-[var(--radio)] p-6">
        <div className="display text-3xl font-semibold">{resultado.creditosHomologados} créditos <span className="text-lg text-[var(--tinta-3)] font-normal">{resultado.creditosPrograma ? `de ${resultado.creditosPrograma}` : ""} homologados</span></div>
        <a className="inline-block mt-3 text-sm text-[var(--acta)] underline" href={`/api/resultado/${token}`}>Descargar el resultado en PDF</a>
        <h2 className="text-lg font-semibold mt-6 mb-2">Homologadas ({homologadas.length})</h2>
        <ul className="text-sm divide-y divide-[var(--regla)]">{homologadas.map((l) => <li key={l.equivalencia_id + l.codigo} className="py-2 flex justify-between gap-4"><span>{l.asignatura}<span className="block text-xs text-[var(--tinta-3)]">por {l.origen}</span></span><span className="mono shrink-0">{l.creditos} cr · nota {l.nota != null ? String(l.nota).replace(".", ",") : "—"}</span></li>)}</ul>
        {noHomologadas.length > 0 && <>
          <h2 className="text-lg font-semibold mt-6 mb-2">No homologadas ({noHomologadas.length})</h2>
          <ul className="text-sm divide-y divide-[var(--regla)]">{noHomologadas.map((l) => <li key={l.equivalencia_id + l.codigo} className="py-2"><span>{l.asignatura}</span><span className="block text-xs text-[var(--tinta-3)]">comparada con {l.origen}</span></li>)}</ul>
        </>}
      </section>

      <section className="mt-6">
        {r.respuesta ? (
          <p className="rounded-lg bg-[var(--hoja-2)] border border-[var(--regla)] px-4 py-3 text-sm">
            {r.respuesta === "acepta" ? "Aceptaste este resultado. La universidad continúa con tu matrícula." : "Apelaste este resultado. El área académica revisará las materias que indicaste y te enviará un nuevo resultado."}
          </p>
        ) : vencido ? (
          <p className="rounded-lg bg-[var(--hoja-2)] border border-[var(--regla)] px-4 py-3 text-sm">Este enlace venció. Pide uno nuevo a la universidad.</p>
        ) : (
          <FormularioRespuesta token={token} lineas={resultado.lineas.map((l) => ({ id: l.equivalencia_id, nombre: l.asignatura, decision: l.decision }))} />
        )}
      </section>
    </main>
  );
}
