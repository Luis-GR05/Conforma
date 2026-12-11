import { z } from "zod";

const envSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  WORKER_POLL_INTERVAL_MS: z.coerce.number().int().min(250).default(1500),
  WORKER_SCAN_TIMEOUT_MS: z.coerce.number().int().min(5000).default(60000),
  WORKER_USER_AGENT: z.string().min(1).default("ConformaBot/0.1 (+https://conforma.example/bot)"),
});

export type WorkerEnv = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): WorkerEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Configuración del worker inválida: ${issues}`);
  }
  return parsed.data;
}
