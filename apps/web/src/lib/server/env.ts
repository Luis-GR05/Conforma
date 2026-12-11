import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { dataSource } from "./data-source";

const supabaseEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  IP_HASH_SALT: z.string().min(32, "IP_HASH_SALT debe tener al menos 32 caracteres"),
  TURNSTILE_SECRET_KEY: z.string().optional(),
});

export type ServerEnv = z.infer<typeof supabaseEnvSchema>;

/** Lo que necesita cualquier petición de escaneo, sea cual sea el origen de datos. */
export interface RequestEnv {
  ipHashSalt: string;
  turnstileSecret: string | undefined;
}

export class ConfigError extends Error {
  override name = "ConfigError";
}

let cached: ServerEnv | null = null;
let memorySalt: string | null = null;

/** Configuración completa de Supabase. Lanza ConfigError si falta algo. */
export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = supabaseEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new ConfigError(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  }
  cached = parsed.data;
  return cached;
}

/**
 * Con Supabase exige toda la configuración. En memoria basta con lo mínimo:
 * si no hay sal de IP se genera una aleatoria que dura lo que dure el proceso.
 */
export function requestEnv(): RequestEnv {
  if (dataSource() === "supabase") {
    const env = serverEnv();
    return { ipHashSalt: env.IP_HASH_SALT, turnstileSecret: env.TURNSTILE_SECRET_KEY || undefined };
  }
  const salt = process.env.IP_HASH_SALT;
  memorySalt ??= salt && salt.length >= 32 ? salt : randomBytes(32).toString("hex");
  return { ipHashSalt: memorySalt, turnstileSecret: process.env.TURNSTILE_SECRET_KEY || undefined };
}
