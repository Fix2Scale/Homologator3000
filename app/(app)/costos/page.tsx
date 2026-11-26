import { Encabezado, Hoja, Ayuda, Vacio } from "@/components/ui";
import { costosPorSolicitud, modoDatos } from "@/lib/datos/consultas";

export const dynamic = "force-dynamic";

const TASA_COP = 4000; // supuesto de la estimación; ajustar a la TRM del día al cotizar

/** A2 · Costo de IA por homologación, para cotizarle al design partner casi a costo. */
export default async function Costos() {
  const filas = await costosPorSolicitud();
  const total = filas.reduce((s, f) => s + f.costo_usd, 0);
  const promedio = filas.length ? total / filas.length : 0;
  const cop = (usd: number) => Math.round(usd * TASA_COP).toLocaleString("es-CO");
  return (
    <>
      <Encabezado titulo="Costo por homologación" sub="Lo que cuesta en IA cada solicitud: extracción de documentos, preselección y juez. Se registra en cada llamada." />
      {modoDatos() === "demo" && <div className="mb-6"><Ayuda>Datos de ejemplo. Con Supabase aquí aparece el consumo real de cada solicitud.</Ayuda></div>}
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Hoja><div className="text-sm text-[var(--tinta-2)]">Promedio por solicitud</div><div className="display text-3xl font-semibold mt-1">{promedio.toFixed(2)} USD</div><div className="text-sm text-[var(--tinta-3)]">≈ {cop(promedio)} COP</div></Hoja>
        <Hoja><div className="text-sm text-[var(--tinta-2)]">Total</div><div className="display text-3xl font-semibold mt-1">{total.toFixed(2)} USD</div><div className="text-sm text-[var(--tinta-3)]">≈ {cop(total)} COP</div></Hoja>
        <Hoja><div className="text-sm text-[var(--tinta-2)]">Solicitudes analizadas</div><div className="display text-3xl font-semibold mt-1">{filas.length}</div></Hoja>
      </div>
      <Hoja relleno={false}>
        {filas.length === 0 ? <Vacio titulo="Todavía no hay consumo" texto="Cuando se analice la primera solicitud aparecerá aquí su costo." /> : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-[var(--tinta-3)]"><tr><th className="px-6 py-3">Aspirante</th><th className="py-3 text-right">Llamadas</th><th className="py-3 text-right">Tokens entrada</th><th className="py-3 text-right">Tokens salida</th><th className="px-6 py-3 text-right">Costo (USD)</th></tr></thead>
            <tbody>{filas.sort((a, b) => b.costo_usd - a.costo_usd).map((f) => (
              <tr key={f.solicitud_id} className="border-t border-[var(--regla)]"><td className="px-6 py-3"><a className="hover:underline" href={`/solicitudes/${f.solicitud_id}`}>{f.aspirante || f.solicitud_id.slice(0, 8)}</a></td><td className="py-3 text-right mono">{f.llamadas}</td><td className="py-3 text-right mono">{f.tokens_entrada.toLocaleString("es-CO")}</td><td className="py-3 text-right mono">{f.tokens_salida.toLocaleString("es-CO")}</td><td className="px-6 py-3 text-right mono">{f.costo_usd.toFixed(4)}</td></tr>
            ))}</tbody>
          </table>
        )}
      </Hoja>
    </>
  );
}
