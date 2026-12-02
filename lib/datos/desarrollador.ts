import "server-only";

/**
 * "Desarrollador": quien prepara los demos (Felipe, Víctor). Puede reiniciar el demo y editar la
 * marca de la universidad. No es un rol de la base: se configura con la variable
 * CORREOS_DESARROLLADOR (correos separados por coma), así no se toca a los administradores.
 */
export function esDesarrollador(correo: string | undefined | null) {
  const lista = process.env.CORREOS_DESARROLLADOR ?? process.env.DEMO_REINICIO_CORREOS ?? "";
  const permitidos = lista.split(",").map((c) => c.trim().toLowerCase()).filter(Boolean);
  return Boolean(correo && permitidos.includes(correo.toLowerCase()));
}
