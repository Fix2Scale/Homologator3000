import { Tarjeta, Boton } from "@/components/ui";
export default function Login() {
  return (
    <div className="max-w-sm mx-auto mt-20">
      <Tarjeta className="p-6 space-y-4">
        <h1 className="text-lg font-semibold">Iniciar sesión</h1>
        <p className="text-sm text-[var(--texto-suave)]">Acceso con correo institucional. En modo demo esta pantalla es informativa.</p>
        <input className="w-full rounded-md border border-[var(--borde)] px-3 py-2 text-sm" placeholder="correo@universidad.edu.co" />
        <Boton>Enviar enlace de acceso</Boton>
      </Tarjeta>
    </div>
  );
}
