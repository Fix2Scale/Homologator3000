"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FolderOpen, GitCompare, Settings, LayoutDashboard, Database, LogOut } from "lucide-react";

const modulos = [
  { grupo: "Inicio", items: [{ href: "/", etiqueta: "Tablero", icono: LayoutDashboard }] },
  { grupo: "Módulo 1 · Catálogo", items: [{ href: "/catalogo", etiqueta: "Programas y syllabus", icono: BookOpen }] },
  { grupo: "Módulo 2 · Ingesta", items: [{ href: "/solicitudes", etiqueta: "Solicitudes", icono: FolderOpen }] },
  { grupo: "Módulo 3 · Homologación", items: [{ href: "/homologacion", etiqueta: "Revisión y actas", icono: GitCompare }] },
  { grupo: "Administración", items: [
    { href: "/configuracion", etiqueta: "Reglas del programa", icono: Settings },
    { href: "/snies", etiqueta: "Catálogo SNIES", icono: Database },
  ] },
];

type Props = {
  tenant: { nombre: string; branding: { color: string; nombreCorto: string } };
  usuario: { correo: string; nombre: string; rol: string } | null;
  modo: "demo" | "supabase";
};

export function BarraLateral({ tenant, usuario, modo }: Props) {
  const ruta = usePathname();
  return (
    <aside className="w-64 shrink-0 border-r bg-[var(--superficie)] border-[var(--borde)] flex flex-col">
      <div className="px-5 py-5 border-b border-[var(--borde)]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg grid place-items-center text-white font-bold" style={{ background: tenant.branding.color }}>
            {tenant.branding.nombreCorto.slice(0, 1)}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{tenant.nombre}</div>
            <div className="text-xs text-[var(--texto-suave)]">Homologaciones</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-5">
        {modulos.map((m) => (
          <div key={m.grupo}>
            <div className="px-2 mb-1 text-[11px] uppercase tracking-wide text-[var(--texto-suave)]">{m.grupo}</div>
            {m.items.map((it) => {
              const activo = it.href === "/" ? ruta === "/" : ruta.startsWith(it.href);
              return (
                <Link key={it.href} href={it.href}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm ${activo ? "bg-[var(--marca-suave)] text-[var(--marca)] font-medium" : "text-[var(--texto)] hover:bg-[var(--fondo)]"}`}>
                  <it.icono size={16} /> {it.etiqueta}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="px-5 py-4 border-t border-[var(--borde)] text-xs text-[var(--texto-suave)] space-y-2">
        {usuario ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0"><div className="truncate text-[var(--texto)]">{usuario.nombre}</div><div className="truncate capitalize">{usuario.rol}</div></div>
            <form action="/auth/salir" method="post"><button className="p-1.5 rounded hover:bg-[var(--fondo)]" title="Cerrar sesión"><LogOut size={14} /></button></form>
          </div>
        ) : null}
        <div>Homologator 3000 · v0.1{modo === "demo" ? " · modo demo" : ""}</div>
      </div>
    </aside>
  );
}
