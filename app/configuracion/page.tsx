import { Titulo, Tarjeta, Boton } from "@/components/ui";
import { reglasDemo, programaDemo } from "@/lib/demo";

function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-sm font-medium">{etiqueta}</div>
      {ayuda && <div className="text-xs text-[var(--texto-suave)] mb-1.5">{ayuda}</div>}
      {children}
    </label>
  );
}
const input = "mt-1 w-full rounded-md border border-[var(--borde)] bg-[var(--superficie)] px-3 py-2 text-sm";

export default function Configuracion() {
  const r = reglasDemo;
  return (
    <>
      <Titulo sub={`Cada universidad y cada programa define sus propios criterios. Estas reglas se traducen en parámetros y en el prompt del evaluador. Programa: ${programaDemo.nombre}.`}
        accion={<Boton>Guardar reglas</Boton>}>Reglas de homologación</Titulo>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Tarjeta className="p-5 space-y-4">
          <h2 className="font-medium">Umbrales de decisión</h2>
          <Campo etiqueta="Homologación automática sugerida (≥ %)" ayuda="Por encima de este valor la IA propone homologar sin marcar alerta. Provisional, a validar con el reglamento."><input className={input} defaultValue={r.umbral_automatico} type="number" /></Campo>
          <Campo etiqueta="Revisión humana obligatoria (≥ %)" ayuda="Entre este valor y el anterior se exige criterio del director."><input className={input} defaultValue={r.umbral_revision} type="number" /></Campo>
          <Campo etiqueta="Tope de créditos homologables (% del programa)" ayuda="Vacío = sin tope."><input className={input} defaultValue={r.tope_porcentaje_creditos ?? ""} type="number" placeholder="p. ej. 50" /></Campo>
        </Tarjeta>
        <Tarjeta className="p-5 space-y-4">
          <h2 className="font-medium">Créditos, notas y alcance</h2>
          <Campo etiqueta="Horas por crédito"><input className={input} defaultValue={r.horas_por_credito} type="number" /></Campo>
          <Campo etiqueta="Nota mínima aprobatoria (escala 0–5)"><input className={input} defaultValue={r.nota_minima} type="number" step="0.1" /></Campo>
          <Campo etiqueta="Semestre mínimo considerado" ayuda="Para tecnologías el programa consideró asignaturas desde 6.º semestre."><input className={input} defaultValue={r.semestre_minimo} type="number" /></Campo>
          <Campo etiqueta="Asignaturas no homologables (códigos)"><input className={input} defaultValue={r.asignaturas_excluidas.join(", ")} /></Campo>
        </Tarjeta>
        <Tarjeta className="p-5 space-y-4 lg:col-span-2">
          <h2 className="font-medium">Equivalencia de calificaciones e instrucciones al evaluador</h2>
          <Campo etiqueta="Tabla de equivalencia de notas" ayuda="Escala de la institución de origen → nota en este programa."><textarea className={`${input} font-mono`} rows={3} defaultValue={JSON.stringify(r.escala_notas, null, 2)} /></Campo>
          <Campo etiqueta="Instrucciones adicionales" ayuda="Texto libre. Se inyecta al prompt del evaluador de equivalencias."><textarea className={input} rows={4} defaultValue={r.instrucciones_adicionales} /></Campo>
        </Tarjeta>
      </div>
    </>
  );
}
