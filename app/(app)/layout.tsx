import { BarraLateral } from "@/components/barra-lateral";
import { obtenerSesion } from "@/lib/sesion";
import { ProgramasProvider } from "@/lib/programas-store";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const sesion = await obtenerSesion();
  return (
    <ProgramasProvider>
    <div className="md:flex min-h-screen">
      <BarraLateral tenant={sesion.tenant} usuario={sesion.usuario} modo={sesion.modo} />
      <main className="flex-1 min-w-0">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 md:py-10">{children}</div>
      </main>
    </div>
    </ProgramasProvider>
  );
}
