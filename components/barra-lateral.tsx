"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, FolderOpen, Grid3x3, SlidersHorizontal, LogOut, Menu, X, Coins, Palette } from "lucide-react";
import { useState } from "react";
import { SelectorPrograma } from "@/components/selector-programa";
import { BotonReiniciarDemo } from "@/components/boton-reiniciar-demo";
import { LogoUniversidad } from "@/components/logo-universidad";
import type { Branding } from "@/lib/marca";

const enlaces = [
  { href: "/", texto: "Inicio", icono: Home, exacto: true },
  { href: "/solicitudes", texto: "Solicitudes", icono: FolderOpen },
  { href: "/plan", texto: "Plan de estudios", icono: Grid3x3 },
  { href: "/reglas", texto: "Reglas", icono: SlidersHorizontal },
  { href: "/costos", texto: "Costos", icono: Coins },
];

type Props = {
  tenant: { nombre: string; branding: Branding };
  usuario: { correo: string; nombre: string; rol: string } | null;
  modo: "demo" | "supabase";
  /** Puede reiniciar el demo y editar la marca (ver lib/datos/desarrollador.ts). */
  desarrollador?: boolean;
};

export function BarraLateral({ tenant, usuario, modo, desarrollador = false }: Props) {
  const menu = desarrollador ? [...enlaces, { href: "/marca", texto: "Marca", icono: Palette }] : enlaces;
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const activo = (e: { href: string; exacto?: boolean }) => (e.exacto ? ruta === e.href : ruta.startsWith(e.href) || (e.href === "/solicitudes" && ruta.startsWith("/homologacion")) || (e.href === "/plan" && ruta.startsWith("/programas")));

  const contenido = (
    <>
      <div className="px-5 py-5 border-b border-[var(--regla)] border-t-4" style={{ borderTopColor: "var(--marca-secundario)" }}>
        <div className="flex items-center gap-3">
          <LogoUniversidad branding={tenant.branding} />
          <div className="min-w-0"><div className="text-sm font-semibold leading-tight">{tenant.nombre}</div><div className="text-xs text-[var(--tinta-3)]">Homologaciones</div></div>
        </div>
      </div>
      <SelectorPrograma />
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Principal">
        {menu.map((e) => (
          <Link key={e.href} href={e.href} onClick={() => setAbierto(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[15px] ${activo(e) ? "bg-[var(--acta-2)] text-[var(--acta)] font-medium" : "text-[var(--tinta)] hover:bg-[var(--hoja-2)]"}`}>
            <e.icono size={18} strokeWidth={1.75} /> {e.texto}
          </Link>
        ))}
      </nav>
      <div className="px-5 py-4 border-t border-[var(--regla)] text-xs text-[var(--tinta-3)] space-y-2">
        {desarrollador && <BotonReiniciarDemo />}
        {usuario && (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0"><div className="truncate text-[var(--tinta)] text-sm">{usuario.nombre}</div><div className="truncate capitalize">{usuario.rol}</div></div>
            <form action="/auth/salir" method="post"><button className="p-2 rounded-lg hover:bg-[var(--hoja-2)]" title="Cerrar sesión" aria-label="Cerrar sesión"><LogOut size={16} /></button></form>
          </div>
        )}
        <div>Homologator{modo === "demo" ? " · datos de ejemplo" : ""}</div>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden md:flex w-64 shrink-0 border-r bg-[var(--hoja)] border-[var(--regla)] flex-col sticky top-0 h-screen">{contenido}</aside>
      <div className="md:hidden sticky top-0 z-20 bg-[var(--hoja)] border-b border-[var(--regla)] flex items-center justify-between px-4 h-14">
        <span className="font-semibold text-sm">{tenant.branding.nombreCorto} · Homologaciones</span>
        <button onClick={() => setAbierto((a) => !a)} aria-label="Menú" className="p-2">{abierto ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
      {abierto && <aside className="md:hidden fixed inset-0 top-14 z-10 bg-[var(--hoja)] flex flex-col">{contenido}</aside>}
    </>
  );
}
