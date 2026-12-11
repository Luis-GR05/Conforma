import { API_ERRORS, normalizeDomain, scanRequestSchema } from "@conforma/core";
import { NextResponse, type NextRequest } from "next/server";
import { dataSource } from "@/lib/server/data-source";
import { ConfigError, requestEnv, type RequestEnv } from "@/lib/server/env";
import { checkPublicTarget, clientIp, hashIp, verifyTurnstile } from "@/lib/server/request-guard";
import { scanRepository } from "@/lib/server/scans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8 * 1024;

function error(message: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export async function POST(request: NextRequest) {
  let env: RequestEnv;
  try {
    env = requestEnv();
  } catch (cause) {
    if (cause instanceof ConfigError) console.error("[api/scan] configuración incompleta:", cause.message);
    return error(API_ERRORS.internal, 503);
  }

  const raw = await request.text().catch(() => "");
  if (raw.length > MAX_BODY_BYTES) return error(API_ERRORS.invalidBody, 413);
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return error(API_ERRORS.invalidBody, 400);
  }

  const parsed = scanRequestSchema.safeParse(json);
  if (!parsed.success) {
    const urlIssue = parsed.error.issues.find((issue) => issue.path[0] === "url");
    return error(urlIssue?.message ?? API_ERRORS.invalidBody, 400);
  }

  const url = new URL(parsed.data.url);
  const ip = clientIp(request.headers);

  if (!(await verifyTurnstile(parsed.data.turnstileToken, ip, env.turnstileSecret))) {
    return error(API_ERRORS.turnstile, 403);
  }

  // En memoria no se visita la web, así que basta la validación estática del destino.
  const target = await checkPublicTarget(url, { resolveDns: dataSource() === "supabase" });
  if (!target.ok) return error(target.reason, 422);

  const result = await scanRepository().create({
    url: url.toString(),
    domain: normalizeDomain(url),
    ipHash: hashIp(ip, env.ipHashSalt),
  });

  switch (result.kind) {
    case "created":
      return NextResponse.json({ id: result.id }, { status: 202, headers: { "Cache-Control": "no-store" } });
    case "rate_hour":
      return error(API_ERRORS.rateHour, 429, { "Retry-After": "3600" });
    case "rate_day":
      return error(API_ERRORS.rateDay, 429, { "Retry-After": "86400" });
    default:
      return error(API_ERRORS.internal, 503);
  }
}
