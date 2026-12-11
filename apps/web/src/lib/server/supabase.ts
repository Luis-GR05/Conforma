import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv } from "./env";

const options = { auth: { persistSession: false, autoRefreshToken: false } } as const;

let admin: SupabaseClient | null = null;
let anon: SupabaseClient | null = null;

/** Service role: solo para operaciones que no expone RLS (alta de escaneos). */
export function supabaseAdmin(): SupabaseClient {
  const env = serverEnv();
  admin ??= createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, options);
  return admin;
}

/** Clave anónima: lecturas públicas a través de las funciones security definer. */
export function supabaseAnon(): SupabaseClient {
  const env = serverEnv();
  anon ??= createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, options);
  return anon;
}
