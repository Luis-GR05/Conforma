import { z } from "zod";
import { AREAS, SCAN_STATUSES, SEVERITIES } from "./types";
import { scanUrlSchema } from "./url";

export const scanRequestSchema = z.object({
  url: scanUrlSchema,
  turnstileToken: z.string().max(4096, "Comprobación antiabuso no válida.").default(""),
});

export type ScanRequest = z.infer<typeof scanRequestSchema>;

export const scanIdSchema = z.string().uuid();

export const publicFindingSchema = z.object({
  area: z.enum(AREAS),
  ruleId: z.string(),
  severity: z.enum(SEVERITIES),
  title: z.string(),
  description: z.string(),
  legalBasis: z.string(),
});

export type PublicFinding = z.infer<typeof publicFindingSchema>;

export const scanStatusResponseSchema = z.object({
  id: z.string().uuid(),
  domain: z.string(),
  status: z.enum(SCAN_STATUSES),
  progress: z.number().int().min(0).max(100),
  score: z.number().int().min(0).max(100).nullable(),
  scoresByArea: z.record(z.enum(AREAS), z.number()).nullable(),
  error: z.string().nullable(),
  createdAt: z.string(),
  finishedAt: z.string().nullable(),
  topFindings: z.array(publicFindingSchema),
});

export type ScanStatusResponse = z.infer<typeof scanStatusResponseSchema>;

/** Errores de la API con mensaje para el usuario. */
export const API_ERRORS = {
  invalidBody: "No hemos entendido la petición. Recarga la página e inténtalo de nuevo.",
  turnstile: "No hemos podido verificar que eres una persona. Recarga la página e inténtalo de nuevo.",
  rateHour: "Has hecho 5 análisis en la última hora. Espera un poco antes de lanzar otro.",
  rateDay: "Has alcanzado el límite de 20 análisis diarios. Vuelve a intentarlo mañana.",
  unreachable: "No hemos encontrado esa web. Revisa que la dirección esté bien escrita.",
  internal: "Ahora mismo no podemos iniciar el análisis. Inténtalo de nuevo en unos minutos.",
  notFound: "No encontramos este análisis. Puede que el enlace sea incorrecto.",
} as const;
