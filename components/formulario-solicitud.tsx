"use client";
import { useActionState, useState } from "react";
import { Hoja, Boton, Ayuda } from "@/components/ui";
import { crearSolicitud } from "@/lib/datos/acciones";

const input = "w-full rounded-lg border border-[var(--regla)] bg-[var(--hoja)] px-4 py-3 text-[15px] focus:border-[var(--acta)]";
function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-sm font-medium mb-1">{etiqueta}</span>{ayuda && <span className="block text-sm text-[var(--tinta-2)] mb-2">{ayuda}</span>}{children}</label>;
}

type ProgramaOpcion = { id: string; nombre: string; planVersion: string; conDatos: boolean };

export function FormularioSolicitud({ programas, modo, programaActivo }: { programas: ProgramaOpcion[]; modo: "demo" | "supabase"; programaActivo?: string }) {
  const [tipo, setTipo] = useState("transferencia");
  const [estado, enviar, enviando] = useActionState(crearSolicitud, undefined);
  const porDefecto = programas.find((p) => p.id === programaActivo && p.conDatos)?.id ?? programas.find((p) => p.conDatos)?.id;
  return (
    <div className="grid md:grid-cols-3 gap-6">
      <Hoja className="md:col-span-2">
        <form action={modo === "supabase" ? enviar : undefined} className="space-y-5">
          <Campo etiqueta="¿Qué quiere homologar el aspirante?">
            <div className="grid sm:grid-cols-3 gap-3">
              {[["transferencia", "Se traslada de otra universidad", "Venía cursando la misma carrera u otra parecida y no terminó. Trae notas y contenidos, no diploma. Es el caso más frecuente."], ["programa", "Ya tiene un título", "Terminó un programa en otra institución, por ejemplo una tecnología, y quiere que se le reconozca lo posible."], ["asignatura", "Una o pocas asignaturas", "Cursó materias sueltas, por ejemplo en un intercambio o un curso."]].map(([v, t, d]) => (
                <label key={v} className={`border rounded-xl p-4 cursor-pointer hover:border-[var(--acta)] ${tipo === v ? "border-[var(--acta)] bg-[var(--acta-2)]" : "border-[var(--regla)]"}`}>
                  <input type="radio" name="tipo" value={v} checked={tipo === v} onChange={() => setTipo(v)} className="sr-only" /><div className="font-medium">{t}</div><div className="text-sm text-[var(--tinta-2)] mt-1">{d}</div>
                </label>
              ))}
            </div>
          </Campo>
          <Campo etiqueta="Nombre del aspirante"><input name="nombre" required className={input} placeholder="Como aparece en el documento de identidad" /></Campo>
          <div className="grid sm:grid-cols-2 gap-4">
            <Campo etiqueta="Tipo de documento"><select name="doc_tipo" className={input} defaultValue="CC"><option value="CC">Cédula de ciudadanía</option><option value="CE">Cédula de extranjería</option><option value="PAS">Pasaporte</option><option value="TI">Tarjeta de identidad</option></select></Campo>
            <Campo etiqueta="Número"><input name="doc_numero" className={`${input} mono`} placeholder="1.033.754.458" /></Campo>
          </div>
          <Campo etiqueta="Institución de origen" ayuda="Escríbela como aparece en el certificado. Si ya hay una escala de notas configurada para ella en Reglas, se usa automáticamente."><input name="institucion" required className={input} placeholder="SENA, Universidad Nacional, Universidad de Buenos Aires…" /></Campo>
          <Campo etiqueta="Programa que cursó allá"><input name="programa_origen" className={input} placeholder="Ingeniería Química, Tecnología en Química Aplicada…" /></Campo>
          <Campo etiqueta="Programa al que aspira" ayuda={programas.some((p) => !p.conDatos) ? "Los programas sin plan de estudios cargado no pueden recibir solicitudes todavía." : undefined}>
            <select name="programa" className={input} defaultValue={porDefecto}>{programas.map((p) => <option key={p.id} value={p.id} disabled={!p.conDatos}>{p.nombre}{p.planVersion ? ` · plan ${p.planVersion}` : ""}{p.conDatos ? "" : " · sin plan cargado"}</option>)}</select>
          </Campo>
          {estado && !estado.ok && <p className="text-sm text-[var(--sello-no)]">{estado.error}</p>}
          <div className="pt-2 flex gap-3">
            {modo === "supabase" ? <Boton tam="lg" type="submit" disabled={enviando}>{enviando ? "Creando…" : "Continuar a documentos →"}</Boton> : <Boton tam="lg" href="/solicitudes/sol-003">Continuar a documentos →</Boton>}
            <Boton variante="fantasma" href="/solicitudes">Cancelar</Boton>
          </div>
        </form>
      </Hoja>
      <div className="space-y-4">
        <Ayuda>El número de documento solo se usa para el resultado y el archivo del ERP. No se comparte con la IA ni con otras universidades.</Ayuda>
        <Ayuda>Si el aspirante viene de una institución que ya hemos analizado antes, el sistema reutiliza lo que ya se decidió y el análisis cuesta menos.</Ayuda>
      </div>
    </div>
  );
}
