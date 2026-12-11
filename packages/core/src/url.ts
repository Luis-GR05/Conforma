import { z } from "zod";

const MAX_URL_LENGTH = 2048;

/** Normaliza la entrada a una URL http(s) absoluta. No valida el destino de red: el SSRF se comprueba en servidor. */
export function normalizeUrlInput(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null;
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (!url.hostname.includes(".") && !url.hostname.startsWith("[")) return null;
  url.hash = "";
  return url;
}

export const scanUrlSchema = z
  .string({ required_error: "Introduce la dirección de tu web." })
  .trim()
  .min(1, "Introduce la dirección de tu web.")
  .max(MAX_URL_LENGTH, "La dirección es demasiado larga.")
  .transform((value, ctx) => {
    const url = normalizeUrlInput(value);
    if (!url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Introduce una dirección web válida, por ejemplo www.tuempresa.es.",
      });
      return z.NEVER;
    }
    return url.toString();
  });

export function normalizeDomain(url: URL): string {
  return url.hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
}
