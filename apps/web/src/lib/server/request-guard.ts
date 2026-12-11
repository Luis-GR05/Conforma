import "server-only";
import { checkResolvedAddresses, checkScanTarget, type UrlCheck } from "@conforma/core";
import { createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** IP del cliente tal como la entrega la plataforma (Vercel fija x-forwarded-for). */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "0.0.0.0";
}

/** HMAC-SHA256 con sal secreta: permite limitar por IP sin poder recuperarla. */
export function hashIp(ip: string, salt: string): string {
  return createHmac("sha256", salt).update(ip).digest("hex");
}

/**
 * Sin clave secreta solo se omite la verificación fuera de producción, para desarrollo local.
 * En producción una configuración incompleta rechaza el envío.
 */
export async function verifyTurnstile(token: string, ip: string, secret: string | undefined): Promise<boolean> {
  if (!secret) return process.env.NODE_ENV !== "production";
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: ip });
    const response = await fetch(TURNSTILE_VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}

/**
 * Validación estática más resolución DNS de todas las IP del host.
 * Con `resolveDns: false` (modo de ejemplo) solo se hace la validación estática:
 * no se visita la web, así que también vale sin conexión y con dominios inventados.
 */
export async function checkPublicTarget(url: URL, { resolveDns = true }: { resolveDns?: boolean } = {}): Promise<UrlCheck> {
  const staticCheck = checkScanTarget(url);
  if (!staticCheck.ok || !resolveDns) return staticCheck;
  try {
    const entries = await lookup(url.hostname, { all: true, verbatim: true });
    return checkResolvedAddresses(entries.map((e) => e.address));
  } catch {
    return checkResolvedAddresses([]);
  }
}
