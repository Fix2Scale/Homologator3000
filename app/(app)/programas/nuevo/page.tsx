"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Encabezado, Hoja, Boton, Ayuda, Pasos } from "@/components/ui";
import { usePrograma, nombreDesdeTitulo } from "@/lib/programas-store";
import { Search, CheckCircle2 } from "lucide-react";

type ProgramaSnies = { nombre: string; nivel_formacion?: string; nivel_academico?: string; nbc?: string; creditos: number | null; periodos: number | null; estado?: string; metodologia?: string };
const input = "w-full rounded-lg border border-[var(--regla)] bg-[var(--hoja)] px-4 py-3 text-[15px]";

export default function NuevoPrograma() {
  const { agregar, programas } = usePrograma();
  const router = useRouter();
  const [lista, setLista] = useState<ProgramaSnies[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [elegido, setElegido] = useState<ProgramaSnies | null>(null);
  const [nombre, setNombre] = useState("");
  const [codigo, setCodigo] = useState("");
  const [version, setVersion] = useState(`${new Date().getFullYear()}-1`);

  useEffect(() => {
    fetch("/api/snies/programas?institucion=1715").then((r) => r.json()).then((d) => setLista(Array.isArray(d) ? d : [])).catch(() => setError("No se pudo consultar el registro SNIES ahora. Intenta de nuevo en un momento."));
  }, []);

  const yaCreados = new Set(programas.map((p) => p.tituloSnies));
  const filtrada = useMemo(() => {
    if (!lista) return [];
    const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const q = norm(busqueda.trim());
    return lista.filter((p) => p.estado === "Activo" && (!q || norm(p.nombre).includes(q) || norm(nombreDesdeTitulo(p.nombre)).includes(q) || norm(p.nbc ?? "").includes(q))).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [lista, busqueda]);

  const elegir = (p: ProgramaSnies) => {
    setElegido(p);
    const n = nombreDesdeTitulo(p.nombre);
    setNombre(n);
    setCodigo(n.split(/\s+/).filter((w) => w.length > 2 && !/^(de|en|la|los|las|del|y)$/i.test(w)).map((w) => w[0].toUpperCase()).join("").slice(0, 4));
  };

  const crear = () => {
    if (!elegido || !nombre.trim()) return;
    agregar({ nombre: nombre.trim(), tituloSnies: elegido.nombre, codigoInterno: codigo.trim() || "PRG", creditos: elegido.creditos, periodos: elegido.periodos, nivel: elegido.nivel_formacion, nbc: elegido.nbc, planVersion: version.trim() || "1" });
    router.push("/plan?nuevo=1");
  };

  return (
    <>
      <Encabezado titulo="Agregar programa" sub="Elige el programa del registro oficial del Ministerio. Créditos y semestres llegan ya llenos; después cargas el plan de estudios." volver={{ href: "/plan", texto: "Plan de estudios" }} />
      <Pasos pasos={["Elegir del registro SNIES", "Confirmar nombre y plan", "Cargar asignaturas"]} actual={elegido ? 1 : 0} />
      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        <Hoja relleno={false}>
          <div className="p-4 border-b border-[var(--regla)]">
            <div className="relative"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tinta-3)]" /><input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className={`${input} pl-10`} placeholder="Busca por nombre o área, por ejemplo: mecánica, petróleos, maestría…" autoFocus /></div>
            <p className="text-xs text-[var(--tinta-3)] mt-2">Programas activos de la Fundación Universidad de América según el SNIES (código 1715).</p>
          </div>
          {error && <p className="p-6 text-sm text-[var(--sello-no)]">{error}</p>}
          {!lista && !error && <p className="p-6 text-sm text-[var(--tinta-2)]">Consultando el registro SNIES…</p>}
          {lista && (
            <ul className="max-h-[520px] overflow-y-auto">
              {filtrada.length === 0 && <li className="p-6 text-sm text-[var(--tinta-2)]">Nada coincide con “{busqueda}”. Prueba con otra palabra o revisa que el programa tenga registro calificado activo.</li>}
              {filtrada.map((p) => {
                const creado = yaCreados.has(p.nombre), sel = elegido?.nombre === p.nombre;
                return (
                  <li key={p.nombre}>
                    <button disabled={creado} onClick={() => elegir(p)} className={`w-full text-left flex items-center gap-4 px-5 py-3.5 border-t border-[var(--regla)] disabled:opacity-50 ${sel ? "bg-[var(--acta-2)]" : "hover:bg-[var(--hoja-2)]"}`}>
                      <div className="flex-1 min-w-0"><div className="font-medium">{nombreDesdeTitulo(p.nombre)} <span className="text-xs text-[var(--tinta-3)] font-normal">· {p.nombre}</span></div><div className="text-sm text-[var(--tinta-2)]">{p.nivel_formacion} · {p.nbc}</div></div>
                      <div className="mono text-sm text-[var(--tinta-2)] whitespace-nowrap">{p.creditos ?? "—"} cr. · {p.periodos ?? "—"} sem.</div>
                      {creado ? <span className="text-xs text-[var(--sello-ok)]">Ya existe</span> : sel ? <CheckCircle2 className="text-[var(--acta)]" size={20} /> : <span className="w-5" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Hoja>

        <div className="space-y-4 lg:sticky lg:top-6">
          {elegido ? (
            <Hoja className="space-y-4">
              <div><div className="text-xs uppercase tracking-wide text-[var(--tinta-3)]">Registro SNIES</div><div className="font-medium mt-1">{elegido.nombre}</div><div className="mono text-sm text-[var(--tinta-2)]">{elegido.creditos ?? "—"} créditos · {elegido.periodos ?? "—"} semestres · {elegido.nivel_formacion}</div></div>
              <label className="block"><span className="block text-sm font-medium mb-1">Nombre como lo llaman en la universidad</span><input className={input} value={nombre} onChange={(e) => setNombre(e.target.value)} /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className="block text-sm font-medium mb-1">Código corto</span><input className={`${input} mono`} value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} maxLength={6} /></label>
                <label className="block"><span className="block text-sm font-medium mb-1">Versión del plan</span><input className={`${input} mono`} value={version} onChange={(e) => setVersion(e.target.value)} placeholder="2026-1" /></label>
              </div>
              <Boton tam="lg" className="w-full" onClick={crear} disabled={!nombre.trim()}>Crear programa</Boton>
              <p className="text-xs text-[var(--tinta-3)]">Hereda las reglas generales de la universidad. Podrás ajustarlas después.</p>
            </Hoja>
          ) : (
            <Ayuda>Elige un programa de la lista. Si no aparece, es porque el Ministerio no lo tiene activo con registro calificado; en ese caso escríbenos y lo cargamos manualmente.</Ayuda>
          )}
        </div>
      </div>
    </>
  );
}
