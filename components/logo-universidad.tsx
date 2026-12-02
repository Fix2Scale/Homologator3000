import type { Branding } from "@/lib/marca";

/** Logo de la universidad; sin imagen, la inicial del nombre corto sobre el color secundario. */
export function LogoUniversidad({ branding, tam = 40 }: { branding: Branding; tam?: number }) {
  if (branding.logo) {
    // eslint-disable-next-line @next/next/no-img-element -- data URL guardado en la base, next/image no aporta nada aquí
    return <img src={branding.logo} alt="" width={tam} height={tam} className="rounded-xl object-contain shrink-0" style={{ width: tam, height: tam }} />;
  }
  return (
    <div className="rounded-xl grid place-items-center text-white display text-lg font-semibold shrink-0" style={{ width: tam, height: tam, background: "var(--marca-secundario)" }}>
      {(branding.nombreCorto || "U").slice(0, 1)}
    </div>
  );
}
