import { BarraLateral } from "@/components/barra-lateral";
import { obtenerSesion } from "@/lib/sesion";
import { ProgramasProvider, type Programa } from "@/lib/programas-store";
import { listarProgramas } from "@/lib/datos/consultas";
import { puedeReiniciarDemo } from "@/lib/datos/reiniciar-demo";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const sesion = await obtenerSesion();
  const iniciales: Programa[] | undefined = sesion.modo === "supabase" && sesion.usuario
    ? (await listarProgramas()).map((p) => ({ id: p.id, nombre: p.nombre, tituloSnies: "", codigoInterno: p.codigo, creditos: p.creditos, periodos: null, planVersion: p.planVersion, conDatos: Boolean(p.planId), creadoEn: "" }))
    : undefined;
  return (
    <ProgramasProvider iniciales={iniciales}>
    <div className="md:flex min-h-screen">
      <BarraLateral tenant={sesion.tenant} usuario={sesion.usuario} modo={sesion.modo} puedeReiniciarDemo={sesion.modo === "supabase" && (await puedeReiniciarDemo(sesion.usuario?.correo))} />
      <main className="flex-1 min-w-0">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-10">{children}</div>
      </main>
    </div>
    </ProgramasProvider>
  );
}
