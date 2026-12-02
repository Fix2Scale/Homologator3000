"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageUp, Trash2, RotateCcw } from "lucide-react";
import { Hoja, Boton } from "@/components/ui";
import { LogoUniversidad } from "@/components/logo-universidad";
import { guardarMarca, restaurarMarcaFUA, type EntradaMarca } from "@/lib/datos/marca";
import { ETIQUETAS_COLOR, MARCA_FUA, esHex, estiloMarca, type ColoresMarca } from "@/lib/marca";

const LADO_LOGO = 320; // px: el logo se reduce en el navegador y se guarda como PNG

/** Reduce la imagen a LADO_LOGO px (sin deformarla) y la devuelve como data URL PNG. */
function leerLogo(archivo: File): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, LADO_LOGO / Math.max(img.naturalWidth || LADO_LOGO, img.naturalHeight || LADO_LOGO));
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.max(1, Math.round((img.naturalWidth || LADO_LOGO) * escala));
      lienzo.height = Math.max(1, Math.round((img.naturalHeight || LADO_LOGO) * escala));
      lienzo.getContext("2d")!.drawImage(img, 0, 0, lienzo.width, lienzo.height);
      URL.revokeObjectURL(url);
      resolver(lienzo.toDataURL("image/png"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error("No se pudo leer la imagen. Usa PNG, JPG o SVG.")); };
    img.src = url;
  });
}

export function EditorMarca({ inicial }: { inicial: EntradaMarca }) {
  const router = useRouter();
  const [m, setM] = useState<EntradaMarca>(inicial);
  const [textoColor, setTextoColor] = useState<ColoresMarca>(inicial.colores);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const archivo = useRef<HTMLInputElement>(null);

  const cambiarColor = (k: keyof ColoresMarca, v: string) => {
    setTextoColor((t) => ({ ...t, [k]: v }));
    if (esHex(v)) setM((x) => ({ ...x, colores: { ...x.colores, [k]: v.toLowerCase() } }));
  };

  const subirLogo = async (f: File | undefined) => {
    if (!f) return;
    try { const logo = await leerLogo(f); setM((x) => ({ ...x, logo })); setMensaje(null); }
    catch (e) { setMensaje({ ok: false, texto: e instanceof Error ? e.message : String(e) }); }
    if (archivo.current) archivo.current.value = "";
  };

  const ejecutar = (accion: () => Promise<{ ok: true } | { ok: false; error: string }>, exito: string) => {
    setMensaje(null);
    iniciar(async () => {
      const r = await accion();
      setMensaje(r.ok ? { ok: true, texto: exito } : { ok: false, texto: r.error });
      if (r.ok) router.refresh();
    });
  };

  const restaurar = () => {
    if (!confirm("¿Volver a la marca de la Fundación Universidad de América? Se pierden el nombre, el logo y los colores actuales.")) return;
    ejecutar(async () => {
      const r = await restaurarMarcaFUA();
      if (r.ok) { setM({ ...MARCA_FUA }); setTextoColor(MARCA_FUA.colores); }
      return r;
    }, "Listo: volvió la marca de la FUA.");
  };

  const campo = "w-full rounded-lg border border-[var(--regla)] bg-[var(--hoja)] px-3 py-2.5 text-[15px]";

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
      <div className="space-y-6">
        <Hoja>
          <h2 className="text-lg font-semibold mb-4">Nombre y logo</h2>
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium">Nombre de la universidad</span>
              <input className={`${campo} mt-1`} value={m.nombre} maxLength={120} onChange={(e) => setM({ ...m, nombre: e.target.value })} />
              <span className="text-xs text-[var(--tinta-3)]">Aparece arriba en el menú, en la página del estudiante y en el PDF del resultado.</span>
            </label>
            <label className="block">
              <span className="text-sm font-medium">Nombre corto</span>
              <input className={`${campo} mt-1`} value={m.nombreCorto} maxLength={30} onChange={(e) => setM({ ...m, nombreCorto: e.target.value })} />
              <span className="text-xs text-[var(--tinta-3)]">Para el celular y para la inicial cuando no hay logo. Ej.: &quot;U. Andes&quot;.</span>
            </label>
            <div>
              <span className="text-sm font-medium">Logo</span>
              <div className="mt-2 flex items-center gap-3">
                <LogoUniversidad branding={{ color: m.colores.secundario, nombreCorto: m.nombreCorto, logo: m.logo }} tam={56} />
                <input ref={archivo} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" className="hidden" onChange={(e) => subirLogo(e.target.files?.[0])} />
                <Boton type="button" variante="secundario" onClick={() => archivo.current?.click()}><ImageUp size={16} /> {m.logo ? "Cambiar logo" : "Subir logo"}</Boton>
                {m.logo && <Boton type="button" variante="fantasma" onClick={() => setM({ ...m, logo: null })}><Trash2 size={16} /> Quitar</Boton>}
              </div>
              <p className="text-xs text-[var(--tinta-3)] mt-2">PNG, JPG o SVG. Mejor cuadrado y con fondo transparente o blanco.</p>
            </div>
          </div>
        </Hoja>

        <Hoja>
          <h2 className="text-lg font-semibold mb-1">Colores</h2>
          <p className="text-sm text-[var(--tinta-2)] mb-4">Elige con el cuadro de color o pega el código (por ejemplo #1f4e8c).</p>
          <div className="grid sm:grid-cols-2 gap-4">
            {(Object.keys(ETIQUETAS_COLOR) as (keyof ColoresMarca)[]).map((k) => (
              <div key={k} className="flex gap-3 items-start">
                <input type="color" aria-label={`Color ${ETIQUETAS_COLOR[k].titulo}`} value={m.colores[k]} onChange={(e) => cambiarColor(k, e.target.value)}
                  className="h-11 w-11 shrink-0 rounded-lg border border-[var(--regla)] bg-[var(--hoja)] cursor-pointer p-1" />
                <label className="flex-1 min-w-0">
                  <span className="text-sm font-medium">{ETIQUETAS_COLOR[k].titulo}</span>
                  <input className={`${campo} mono mt-1 py-1.5 text-sm ${esHex(textoColor[k]) ? "" : "border-[var(--sello-no)]"}`} value={textoColor[k]} onChange={(e) => cambiarColor(k, e.target.value.trim())} />
                  <span className="text-xs text-[var(--tinta-3)]">{ETIQUETAS_COLOR[k].uso}</span>
                </label>
              </div>
            ))}
          </div>
        </Hoja>

        <div className="flex flex-wrap items-center gap-3">
          <Boton tam="lg" disabled={pendiente} onClick={() => ejecutar(() => guardarMarca(m), "Guardado. Ya se ve en toda la plataforma.")}>{pendiente ? "Guardando…" : "Guardar cambios"}</Boton>
          <Boton variante="secundario" disabled={pendiente} onClick={restaurar}><RotateCcw size={16} /> Volver a la marca de la FUA</Boton>
          {mensaje && <span role="status" className={`text-sm ${mensaje.ok ? "text-[var(--sello-ok)]" : "text-[var(--sello-no)]"}`}>{mensaje.texto}</span>}
        </div>
      </div>

      {/* Vista previa: aplica los colores solo a este recuadro hasta que se guarde. */}
      <aside className="lg:sticky lg:top-8">
        <div className="text-xs uppercase tracking-wide text-[var(--tinta-3)] mb-2">Vista previa</div>
        <div className="rounded-[var(--radio)] border border-[var(--regla)] overflow-hidden" style={estiloMarca(m.colores)}>
          <div className="bg-[var(--hoja)] border-t-4 px-4 py-4 border-b border-[var(--regla)]" style={{ borderTopColor: "var(--marca-secundario)" }}>
            <div className="flex items-center gap-3">
              <LogoUniversidad branding={{ color: m.colores.secundario, nombreCorto: m.nombreCorto, logo: m.logo }} />
              <div className="min-w-0"><div className="text-sm font-semibold leading-tight truncate">{m.nombre || "Nombre de la universidad"}</div><div className="text-xs text-[var(--tinta-3)]">Homologaciones</div></div>
            </div>
          </div>
          <div className="bg-[var(--hoja)] px-3 py-3 space-y-1 text-sm">
            <div className="px-3 py-2 rounded-lg bg-[var(--acta-2)] text-[var(--acta)] font-medium">Solicitudes</div>
            <div className="px-3 py-2 rounded-lg">Plan de estudios</div>
          </div>
          <div className="bg-[var(--papel)] p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm"><span className="h-6 w-6 rounded-full grid place-items-center text-xs font-semibold bg-[var(--acta)] text-white">4</span> Decisión</div>
            <span className="inline-block text-xs px-2 py-1 rounded-full bg-[var(--acta-2)] text-[var(--acta)]">En curso</span>
            <div><span className="inline-flex px-4 py-2.5 rounded-lg text-sm font-medium bg-[var(--acta)] text-white">Decidir propuestas</span></div>
            <span className="text-sm text-[var(--acta)] underline">Un enlace</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
