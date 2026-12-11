import "server-only";

export type DataSource = "memory" | "supabase";

/**
 * Origen de los datos del servidor.
 * - `DATA_SOURCE=memory`: escaneos simulados y ejemplos en memoria, sin base de datos ni worker.
 * - `DATA_SOURCE=supabase`: escaneos reales contra Supabase y el worker.
 * Sin valor explícito se usa Supabase solo si hay URL configurada.
 */
export function dataSource(): DataSource {
  const explicit = process.env.DATA_SOURCE?.trim().toLowerCase();
  if (explicit === "memory" || explicit === "supabase") return explicit;
  return process.env.NEXT_PUBLIC_SUPABASE_URL ? "supabase" : "memory";
}

export function isDemoMode(): boolean {
  return dataSource() === "memory";
}
