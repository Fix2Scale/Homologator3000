import type { Metadata } from "next";
import "./globals.css";
import { BarraLateral } from "@/components/barra-lateral";
import { tenantDemo } from "@/lib/demo";

export const metadata: Metadata = {
  title: "Homologator",
  description: "Homologación académica asistida por IA",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen">
        <div className="flex min-h-screen">
          <BarraLateral tenant={tenantDemo} />
          <main className="flex-1 min-w-0">
            <div className="max-w-6xl mx-auto px-6 py-8">{children}</div>
          </main>
        </div>
      </body>
    </html>
  );
}
