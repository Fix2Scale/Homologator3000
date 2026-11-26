import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Servidor autocontenido para la imagen Docker (despliegue en la infraestructura de la universidad).
  output: "standalone",
  // Los PDF de un programa completo pueden ser grandes; las acciones del servidor no reciben archivos
  // (se suben directo a Storage), así que este límite solo cubre formularios.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
};

export default nextConfig;
