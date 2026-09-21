"use client";
import { Encabezado, Hoja, Boton, Pasos, Ayuda } from "@/components/ui";
import { usePrograma } from "@/lib/programas-store";
import { useState } from "react";

const input = "w-full rounded-lg border border-[var(--regla)] bg-[var(--hoja)] px-4 py-3 text-[15px] focus:border-[var(--acta)]";
function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-sm font-medium mb-1">{etiqueta}</span>{ayuda && <span className="block text-sm text-[var(--tinta-2)] mb-2">{ayuda}</span>}{children}</label>;
}

export default function NuevaSolicitud() {
  const { programas, activo } = usePrograma();
  const [tipo, setTipo] = useState("transferencia");
  return (
    <>
      <Encabezado titulo="Nueva homologación" sub="Tres datos y listo. Los documentos se suben en el siguiente paso." volver={{ href: "/solicitudes", texto: "Solicitudes" }} />
      <Pasos pasos={["Datos", "Documentos", "Análisis", "Decisión", "Acta"]} actual={0} />
      <div className="grid md:grid-cols-3 gap-6">
        <Hoja className="md:col-span-2 space-y-5">
          <Campo etiqueta="¿Qué quiere homologar el aspirante?">
            <div className="grid sm:grid-cols-3 gap-3">
              {[["transferencia", "Se traslada de otra universidad", "Venía cursando la misma carrera u otra parecida y no terminó. Trae notas y contenidos, no diploma. Es el caso más frecuente."], ["programa", "Ya tiene un título", "Terminó un programa en otra institución, por ejemplo una tecnología, y quiere que se le reconozca lo posible."], ["asignatura", "Una o pocas asignaturas", "Cursó materias sueltas, por ejemplo en un intercambio o un curso."]].map(([v, t, d]) => (
                <label key={v} className={`border rounded-xl p-4 cursor-pointer hover:border-[var(--acta)] ${tipo === v ? "border-[var(--acta)] bg-[var(--acta-2)]" : "border-[var(--regla)]"}`}>
                  <input type="radio" name="tipo" value={v} checked={tipo === v} onChange={() => setTipo(v)} className="sr-only" /><div className="font-medium">{t}</div><div className="text-sm text-[var(--tinta-2)] mt-1">{d}</div>
                </label>
              ))}
            </div>
          </Campo>
          <Campo etiqueta="Nombre del aspirante"><input className={input} placeholder="Como aparece en el documento de identidad" /></Campo>
          <div className="grid sm:grid-cols-2 gap-4">
            <Campo etiqueta="Tipo de documento"><select className={input} defaultValue="CC"><option value="CC">Cédula de ciudadanía</option><option value="CE">Cédula de extranjería</option><option value="PAS">Pasaporte</option><option value="TI">Tarjeta de identidad</option></select></Campo>
            <Campo etiqueta="Número"><input className={`${input} mono`} placeholder="1.033.754.458" /></Campo>
          </div>
          <Campo etiqueta="Institución de origen" ayuda="Empieza a escribir y elige de la lista oficial del Ministerio (SNIES). Si es extranjera o no aparece, escríbela completa."><input className={input} placeholder="SENA, Universidad Nacional, Universidad de Buenos Aires…" /></Campo>
          <Campo etiqueta="Programa al que aspira" ayuda={programas.some((p) => !p.conDatos) ? "Los programas sin plan de estudios cargado no pueden recibir solicitudes todavía." : undefined}><select className={input} defaultValue={activo.conDatos ? activo.id : programas.find((p) => p.conDatos)?.id}>{programas.map((p) => <option key={p.id} value={p.id} disabled={!p.conDatos}>{p.nombre} · plan {p.planVersion}{p.conDatos ? "" : " · sin plan cargado"}</option>)}</select></Campo>
          <div className="pt-2 flex gap-3"><Boton tam="lg" href="/solicitudes/sol-003">Continuar a documentos →</Boton><Boton variante="fantasma" href="/solicitudes">Cancelar</Boton></div>
        </Hoja>
        <div className="space-y-4">
          <Ayuda>El número de documento solo se usa para el acta. No se comparte con la IA ni con otras universidades.</Ayuda>
          <Ayuda>Si el aspirante viene de una institución que ya hemos analizado antes, el sistema reutiliza lo aprendido y el análisis tarda minutos.</Ayuda>
        </div>
      </div>
    </>
  );
}
