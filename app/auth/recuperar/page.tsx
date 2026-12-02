"use client";
import { useActionState } from "react";
import { Boton } from "@/components/ui";
import { enviarRecuperacion } from "./acciones";

const input = "w-full rounded-lg border border-[var(--regla)] px-4 py-3 text-[15px] bg-[var(--hoja)]";

export default function Recuperar() {
  const [estado, accion, pendiente] = useActionState(enviarRecuperacion, undefined);
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-5">
        <div><h2 className="text-2xl font-semibold">¿Olvidaste tu contraseña?</h2><p className="text-sm text-[var(--tinta-2)] mt-1">Te mandamos un enlace al correo para que pongas una nueva.</p></div>
        {estado?.enviado ? (
          <p className="text-sm bg-[var(--sello-ok-2)] text-[var(--sello-ok)] rounded-lg px-3 py-2">Si ese correo tiene cuenta, en unos minutos te llega el enlace. Revisa también la carpeta de spam.</p>
        ) : (
          <form action={accion} className="space-y-5">
            <label className="block"><span className="block text-sm font-medium mb-1">Correo</span><input name="correo" type="email" autoComplete="email" className={input} required /></label>
            {estado?.error && <p className="text-sm text-[var(--sello-no)] bg-[var(--sello-no-2)] rounded-lg px-3 py-2">{estado.error}</p>}
            <Boton type="submit" tam="lg" className="w-full" disabled={pendiente}>{pendiente ? "Enviando…" : "Enviar enlace"}</Boton>
          </form>
        )}
        <a href="/login" className="block text-sm text-center text-[var(--acta)]">Volver a iniciar sesión</a>
      </div>
    </div>
  );
}
