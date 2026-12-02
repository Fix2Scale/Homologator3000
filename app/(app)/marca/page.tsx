import { notFound } from "next/navigation";
import { Encabezado } from "@/components/ui";
import { EditorMarca } from "@/components/editor-marca";
import { obtenerSesion } from "@/lib/sesion";
import { esDesarrollador } from "@/lib/datos/desarrollador";
import { coloresDe } from "@/lib/marca";

export const dynamic = "force-dynamic";

/** Pestaña "Marca": solo la ven los desarrolladores (quienes preparan los demos). */
export default async function Marca() {
  const sesion = await obtenerSesion();
  if (sesion.modo !== "supabase" || !esDesarrollador(sesion.usuario?.correo)) notFound();
  const b = sesion.tenant.branding;
  return (
    <>
      <Encabezado titulo="Marca de la universidad" sub="Cambia el nombre, el logo y los colores antes de un demo. Se aplica a toda la plataforma y a la página que ve el estudiante. Los colores de las decisiones (verde, ámbar y rojo) no cambian." />
      <EditorMarca inicial={{ nombre: sesion.tenant.nombre, nombreCorto: b.nombreCorto, logo: b.logo ?? null, colores: coloresDe(b) }} />
    </>
  );
}
