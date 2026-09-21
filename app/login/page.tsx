"use client";
import { useActionState } from "react";
import { Tarjeta, Boton } from "@/components/ui";
import { iniciarSesion } from "./acciones";

const input = "w-full rounded-md border border-[var(--borde)] px-3 py-2 text-sm bg-[var(--superficie)]";

export default function Login() {
  const [estado, accion, pendiente] = useActionState(iniciarSesion, undefined);
  return (
    <div className="max-w-sm mx-auto mt-20">
      <Tarjeta className="p-6">
        <form action={accion} className="space-y-4">
          <div>
            <h1 className="text-lg font-semibold">Iniciar sesión</h1>
            <p className="text-sm text-[var(--texto-suave)]">Acceso para el equipo de homologaciones.</p>
          </div>
          <input name="correo" type="email" autoComplete="email" className={input} placeholder="correo@universidad.edu.co" required />
          <input name="clave" type="password" autoComplete="current-password" className={input} placeholder="Contraseña" required />
          {estado?.error && <p className="text-sm text-[var(--error)]">{estado.error}</p>}
          <Boton type="submit" disabled={pendiente}>{pendiente ? "Entrando…" : "Entrar"}</Boton>
        </form>
      </Tarjeta>
    </div>
  );
}
