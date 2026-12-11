import "server-only";

/**
 * Modo demostración: los datos viven en memoria y /entrar muestra accesos rápidos
 * con las cuentas de ejemplo. Se desactiva con DEMO_MODE=false.
 */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE?.trim().toLowerCase() !== "false";
}
