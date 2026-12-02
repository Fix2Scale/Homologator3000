"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Boton } from "@/components/ui";
import { crearClienteNavegador } from "@/lib/supabase/client";

const input = "w-full rounded-lg border border-[var(--regla)] px-4 py-3 text-[15px] bg-[var(--hoja)]";

/**
 * Pantalla del enlace "Restablecer contraseña" que manda Supabase. El enlace trae la sesión de
 * recuperación en el fragmento (#access_token=…&type=recovery); aquí se abre esa sesión y se
 * pide la contraseña nueva. Si el enlace venció, se explica cómo pedir otro.
 */
export default function Restablecer() {
  const router = useRouter();
  const [estado, setEstado] = useState<"cargando" | "listo" | "invalido">("cargando");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, setPendiente] = useState(false);

  useEffect(() => {
    const supabase = crearClienteNavegador();
    const h = new URLSearchParams(window.location.hash.slice(1));
    // Quita los tokens de la barra de direcciones para que no queden en el historial.
    if (window.location.hash) history.replaceState(null, "", window.location.pathname);
    (async () => {
      if (h.get("error")) { setEstado("invalido"); return; }
      const access_token = h.get("access_token"), refresh_token = h.get("refresh_token");
      if (access_token && refresh_token) {
        const { error: e } = await supabase.auth.setSession({ access_token, refresh_token });
        setEstado(e ? "invalido" : "listo");
        return;
      }
      const { data } = await supabase.auth.getUser();
      setEstado(data.user ? "listo" : "invalido");
    })();
  }, []);

  const guardar = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault(); // onSubmit y no action: así los campos no se borran si hay un error
    const form = new FormData(ev.currentTarget);
    const clave = String(form.get("clave") ?? ""), repetir = String(form.get("repetir") ?? "");
    if (clave.length < 8) { setError("La contraseña debe tener al menos 8 caracteres."); return; }
    if (clave !== repetir) { setError("Las dos contraseñas no coinciden."); return; }
    setError(null); setPendiente(true);
    const { error: e } = await crearClienteNavegador().auth.updateUser({ password: clave });
    setPendiente(false);
    if (e) { setError(e.message.includes("different from the old") ? "Elige una contraseña distinta a la anterior." : "No se pudo guardar. Pide un enlace nuevo e inténtalo otra vez."); return; }
    router.replace("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-5">
        <div><h2 className="text-2xl font-semibold">Nueva contraseña</h2><p className="text-sm text-[var(--tinta-2)] mt-1">Escribe la contraseña que vas a usar para entrar desde ahora.</p></div>
        {estado === "cargando" && <p className="text-sm text-[var(--tinta-2)]">Revisando el enlace…</p>}
        {estado === "invalido" && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--sello-no)] bg-[var(--sello-no-2)] rounded-lg px-3 py-2">Este enlace ya se usó o venció. Pide uno nuevo.</p>
            <Boton href="/auth/recuperar" tam="lg" className="w-full">Pedir otro enlace</Boton>
          </div>
        )}
        {estado === "listo" && (
          <form onSubmit={guardar} className="space-y-5">
            <label className="block"><span className="block text-sm font-medium mb-1">Contraseña nueva</span><input name="clave" type="password" autoComplete="new-password" minLength={8} className={input} required /></label>
            <label className="block"><span className="block text-sm font-medium mb-1">Repítela</span><input name="repetir" type="password" autoComplete="new-password" minLength={8} className={input} required /></label>
            {error && <p className="text-sm text-[var(--sello-no)] bg-[var(--sello-no-2)] rounded-lg px-3 py-2">{error}</p>}
            <Boton type="submit" tam="lg" className="w-full" disabled={pendiente}>{pendiente ? "Guardando…" : "Guardar y entrar"}</Boton>
          </form>
        )}
      </div>
    </div>
  );
}
