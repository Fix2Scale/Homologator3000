import { BarraLateral } from "@/components/barra-lateral";
import { obtenerSesion } from "@/lib/sesion";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const sesion = await obtenerSesion();
  return (
    <div className="flex min-h-screen">
      <BarraLateral tenant={sesion.tenant} usuario={sesion.usuario} modo={sesion.modo} />
      <main className="flex-1 min-w-0">
        <div className="max-w-6xl mx-auto px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
