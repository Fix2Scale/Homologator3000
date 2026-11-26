import { Encabezado, Pasos } from "@/components/ui";
import { FormularioSolicitud } from "@/components/formulario-solicitud";
import { listarProgramas, modoDatos } from "@/lib/datos/consultas";

export const dynamic = "force-dynamic";

export default async function NuevaSolicitud() {
  const programas = (await listarProgramas()).map((p) => ({ id: p.id, nombre: p.nombre, planVersion: p.planVersion, conDatos: Boolean(p.planId) }));
  return (
    <>
      <Encabezado titulo="Nueva homologación" sub="Unos pocos datos y listo. Los documentos se suben en el siguiente paso." volver={{ href: "/solicitudes", texto: "Solicitudes" }} />
      <Pasos pasos={["Datos", "Documentos", "Análisis", "Decisión", "Resultado"]} actual={0} />
      <FormularioSolicitud programas={programas} modo={modoDatos()} />
    </>
  );
}
