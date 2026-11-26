"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Boton } from "@/components/ui";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { registrarDocumento, analizarSolicitud, registrarSyllabus } from "@/lib/datos/acciones";
import { Upload, Sparkles, Loader2 } from "lucide-react";

const ACEPTA = ".pdf,.docx,.png,.jpg,.jpeg,.webp";
const nombreSeguro = (n: string) => n.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.\-]+/g, "_").slice(-120);

/** Sube el archivo directo a Storage (carpeta del tenant, protegida por RLS) y luego lo registra. */
async function subirArchivo(tenantId: string, carpeta: string, archivo: File) {
  const ruta = `${tenantId}/${carpeta}/${crypto.randomUUID()}-${nombreSeguro(archivo.name)}`;
  const { error } = await crearClienteNavegador().storage.from("documentos").upload(ruta, archivo, { contentType: archivo.type || undefined });
  if (error) throw new Error(`No se pudo subir ${archivo.name}: ${error.message}`);
  return ruta;
}

export function SubirDocumento({ tenantId, solicitudId, tipo, modo }: { tenantId: string; solicitudId: string; tipo: string; modo: "demo" | "supabase" }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [subiendo, iniciar] = useTransition();
  const router = useRouter();
  if (modo === "demo") return <Boton variante="secundario" disabled title="En modo demo no se suben archivos"><Upload size={16} /> Subir</Boton>;
  return (
    <div className="text-right">
      <input ref={input} type="file" accept={ACEPTA} className="hidden" onChange={(e) => {
        const archivo = e.target.files?.[0];
        if (!archivo) return;
        iniciar(async () => {
          try {
            const ruta = await subirArchivo(tenantId, solicitudId, archivo);
            const r = await registrarDocumento({ solicitudId, tipo, nombre: archivo.name, ruta, mime: archivo.type });
            if (!r.ok) throw new Error(r.error);
            setError(null);
            router.refresh();
          } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
        });
      }} />
      <Boton variante="secundario" disabled={subiendo} onClick={() => input.current?.click()}>{subiendo ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} {subiendo ? "Subiendo…" : "Subir"}</Boton>
      {error && <p className="text-xs text-[var(--sello-no)] mt-1 max-w-[220px]">{error}</p>}
    </div>
  );
}

export function BotonAnalizar({ solicitudId, habilitado, modo }: { solicitudId: string; habilitado: boolean; modo: "demo" | "supabase" }) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();
  const router = useRouter();
  return (
    <div className="text-right">
      <Boton tam="lg" disabled={!habilitado || enviando || modo === "demo"} onClick={() => iniciar(async () => {
        const r = await analizarSolicitud(solicitudId);
        if (!r.ok) setError(r.error); else router.refresh();
      })}><Sparkles size={18} /> {enviando ? "Iniciando…" : "Analizar con IA"}</Boton>
      {error && <p className="text-xs text-[var(--sello-no)] mt-1">{error}</p>}
    </div>
  );
}

/**
 * Mientras haya trabajos pendientes, pide al servidor que procese el siguiente (uno por llamada, < 300 s)
 * y refresca la pantalla. Así funciona en Vercel Hobby, donde el cron solo corre una vez al día.
 */
export function ProcesadorCola({ activo, pendientes }: { activo: boolean; pendientes: number }) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState<string | null>(null);
  useEffect(() => {
    if (!activo) return;
    let vivo = true;
    (async () => {
      while (vivo) {
        const res = await fetch("/api/trabajos/procesar", { method: "POST" }).catch(() => null);
        if (!vivo) return;
        if (!res) { setMensaje("Sin conexión. Reintentando…"); await new Promise((r) => setTimeout(r, 5000)); continue; }
        const j = await res.json().catch(() => ({}));
        if (!res.ok) { setMensaje(j.error ?? "No se pudo procesar."); return; }
        if (j.error) setMensaje(`Un paso falló y se reintentará: ${j.error}`);
        router.refresh();
        if (!j.procesado) return;
      }
    })();
    return () => { vivo = false; };
  }, [activo, router]);
  if (!activo && !mensaje) return null;
  return <p className="text-sm text-[var(--tinta-2)] inline-flex items-center gap-2">{activo && <Loader2 size={14} className="animate-spin" />}{mensaje ?? `Procesando… quedan ${pendientes} pasos.`}</p>;
}

export function SubirSyllabus({ tenantId, asignaturaId }: { tenantId: string; asignaturaId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [subiendo, iniciar] = useTransition();
  const router = useRouter();
  return (
    <span>
      <input ref={input} type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => {
        const archivo = e.target.files?.[0];
        if (!archivo) return;
        iniciar(async () => {
          try {
            const ruta = await subirArchivo(tenantId, `syllabus/${asignaturaId}`, archivo);
            const r = await registrarSyllabus(asignaturaId, ruta);
            if (!r.ok) throw new Error(r.error);
            setError(null);
            router.refresh();
          } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
        });
      }} />
      <button className="text-sm text-[var(--acta)] hover:underline disabled:opacity-50" disabled={subiendo} onClick={() => input.current?.click()}>{subiendo ? "Subiendo…" : "Subir syllabus"}</button>
      {error && <span className="block text-xs text-[var(--sello-no)]">{error}</span>}
    </span>
  );
}
