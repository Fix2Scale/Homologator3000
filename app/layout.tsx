import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Homologator",
  description: "Homologación académica asistida por IA",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
