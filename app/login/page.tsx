"use client";
import { useActionState, useEffect } from "react";
import { Boton } from "@/components/ui";
import { iniciarSesion } from "./acciones";

const input = "w-full rounded-lg border border-[var(--regla)] px-4 py-3 text-[15px] bg-[var(--hoja)]";

export default function Login() {
  const [estado, accion, pendiente] = useActionState(iniciarSesion, undefined);
  // Los enlaces de Supabase llegan a la raíz y el proxy los manda aquí conservando el #fragmento:
  // si es una recuperación de contraseña, se sigue a la pantalla para ponerla.
  useEffect(() => {
    if (/(^|&)type=recovery(&|$)/.test(window.location.hash.slice(1)) || /error_code=otp_expired/.test(window.location.hash)) {
      window.location.replace(`/auth/restablecer${window.location.hash}`);
    }
  }, []);
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-[var(--acta-3)] text-white">
        <div className="text-sm opacity-80">Homologator</div>
        <div>
          <h1 className="text-5xl leading-[1.05] font-semibold max-w-md">Reconocer lo que el estudiante ya sabe, en una hora y no en una tarde.</h1>
          <p className="mt-6 max-w-md opacity-80 leading-relaxed">La IA lee los documentos y compara con cada syllabus. El director decide y firma el acta.</p>
        </div>
        <div className="text-xs opacity-60">Fix2Scale · datos tratados según la Ley 1581 de 2012</div>
      </div>
      <div className="flex items-center justify-center p-6">
        <form action={accion} className="w-full max-w-sm space-y-5">
          <div><h2 className="text-2xl font-semibold">Iniciar sesión</h2><p className="text-sm text-[var(--tinta-2)] mt-1">Acceso para el equipo de homologaciones de la universidad.</p></div>
          <label className="block"><span className="block text-sm font-medium mb-1">Correo</span><input name="correo" type="email" autoComplete="email" className={input} placeholder="nombre@universidad.edu.co" required /></label>
          <label className="block"><span className="block text-sm font-medium mb-1">Contraseña</span><input name="clave" type="password" autoComplete="current-password" className={input} required /></label>
          <a href="/auth/recuperar" className="block text-sm text-[var(--acta)] -mt-2">¿Olvidaste tu contraseña?</a>
          {estado?.error && <p className="text-sm text-[var(--sello-no)] bg-[var(--sello-no-2)] rounded-lg px-3 py-2">{estado.error}</p>}
          <Boton type="submit" tam="lg" className="w-full" disabled={pendiente}>{pendiente ? "Entrando…" : "Entrar"}</Boton>
          <p className="text-xs text-[var(--tinta-3)] text-center">¿Sin acceso? Pídelo al administrador de tu programa.</p>
        </form>
      </div>
    </div>
  );
}
