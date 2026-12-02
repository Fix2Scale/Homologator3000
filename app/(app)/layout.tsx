import { BarraLateral } from "@/components/barra-lateral";
import { obtenerSesion } from "@/lib/sesion";
import { ProgramasProvider, type Programa } from "@/lib/programas-store";
import { listarProgramas } from "@/lib/datos/consultas";
import { esDesarrollador } from "@/lib/datos/desarrollador";
import { coloresDe, variablesMarca } from "@/lib/marca";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const sesion = await obtenerSesion();
  const iniciales: Programa[] | undefined = sesion.modo === "supabase" && sesion.usuario
    ? (await listarProgramas()).map((p) => ({ id: p.id, nombre: p.nombre, tituloSnies: "", codigoInterno: p.codigo, creditos: p.creditos, periodos: null, planVersion: p.planVersion, conDatos: Boolean(p.planId), creadoEn: "" }))
    : undefined;
  const desarrollador = sesion.modo === "supabase" && esDesarrollador(sesion.usuario?.correo);
  return (
    <ProgramasProvider iniciales={iniciales}>
    {/* Colores de la universidad (pestaña Marca). Solo hex validados: ver lib/marca.ts. */}
    <style>{`:root{${variablesMarca(coloresDe(sesion.tenant.branding))}}`}</style>
    <div className="md:flex min-h-screen">
      <BarraLateral tenant={sesion.tenant} usuario={sesion.usuario} modo={sesion.modo} desarrollador={desarrollador} />
      <main className="flex-1 min-w-0">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-10">{children}</div>
      </main>
    </div>
    </ProgramasProvider>
  );
}
