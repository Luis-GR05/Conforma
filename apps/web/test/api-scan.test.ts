import { API_ERRORS } from "@conforma/core";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const lookup = vi.fn();

vi.mock("@/lib/server/supabase", () => ({
  supabaseAdmin: () => ({ rpc }),
  supabaseAnon: () => ({ rpc }),
}));
vi.mock("node:dns/promises", () => ({ lookup: (...args: unknown[]) => lookup(...args) }));

const SCAN_ID = "3f2b8f8e-2f4a-4b8e-9a51-0d2b6f1e7c11";

function setEnv(overrides: Record<string, string | undefined> = {}) {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proyecto.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubEnv("IP_HASH_SALT", "s".repeat(40));
  vi.stubEnv("TURNSTILE_SECRET_KEY", "");
  for (const [key, value] of Object.entries(overrides)) vi.stubEnv(key, value as string);
}

async function loadPost() {
  vi.resetModules();
  return (await import("@/app/api/scan/route")).POST;
}

function post(body: unknown, ip = "203.0.113.9") {
  return new NextRequest("https://conforma.test/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `${ip}, 10.0.0.1` },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/scan", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    rpc.mockReset();
    lookup.mockReset();
    lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
    setEnv();
  });

  it("crea el escaneo y devuelve 202 con el id", async () => {
    rpc.mockResolvedValue({ data: [{ scan_id: SCAN_ID, outcome: "ok" }], error: null });
    const POST = await loadPost();
    const response = await POST(post({ url: "WWW.TuEmpresa.es/contacto", turnstileToken: "" }));
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ id: SCAN_ID });

    const [fn, args] = rpc.mock.calls[0] as [string, Record<string, string>];
    expect(fn).toBe("create_scan");
    expect(args.p_url).toBe("https://www.tuempresa.es/contacto");
    expect(args.p_domain).toBe("tuempresa.es");
    expect(args.p_ip_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(args.p_ip_hash).not.toContain("203.0.113.9");
  });

  it("usa la primera IP de x-forwarded-for para el hash", async () => {
    rpc.mockResolvedValue({ data: [{ scan_id: SCAN_ID, outcome: "ok" }], error: null });
    const POST = await loadPost();
    await POST(post({ url: "tuempresa.es" }, "198.51.100.7"));
    await POST(post({ url: "tuempresa.es" }, "198.51.100.7"));
    await POST(post({ url: "tuempresa.es" }, "198.51.100.8"));
    const hashes = rpc.mock.calls.map((call) => (call[1] as { p_ip_hash: string }).p_ip_hash);
    expect(hashes[0]).toBe(hashes[1]);
    expect(hashes[0]).not.toBe(hashes[2]);
  });

  it("rechaza cuerpos inválidos con mensaje en español", async () => {
    const POST = await loadPost();
    const notJson = await POST(post("{"));
    expect(notJson.status).toBe(400);
    expect((await notJson.json()).error).toBe(API_ERRORS.invalidBody);

    const badUrl = await POST(post({ url: "ftp://x.es" }));
    expect(badUrl.status).toBe(400);
    expect((await badUrl.json()).error).toMatch(/dirección web válida/);
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["localhost", "http://localhost:3000/"],
    ["IP privada literal", "http://192.168.1.1/"],
    ["metadatos de la nube", "http://169.254.169.254/latest"],
    ["puerto no estándar", "https://tuempresa.es:8443/"],
  ])("bloquea SSRF: %s", async (_name, url) => {
    const POST = await loadPost();
    const response = await POST(post({ url }));
    // 400 si ya lo rechaza la validación de URL; 422 si lo rechaza el control de destino.
    expect([400, 422]).toContain(response.status);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("bloquea dominios públicos que resuelven a IP internas", async () => {
    lookup.mockResolvedValue([
      { address: "93.184.216.34", family: 4 },
      { address: "10.0.0.8", family: 4 },
    ]);
    const POST = await loadPost();
    const response = await POST(post({ url: "rebind.example.com" }));
    expect(response.status).toBe(422);
    expect((await response.json()).error).toMatch(/internas o privadas/);
  });

  it("responde 422 si el dominio no existe", async () => {
    lookup.mockRejectedValue(Object.assign(new Error("ENOTFOUND"), { code: "ENOTFOUND" }));
    const POST = await loadPost();
    const response = await POST(post({ url: "no-existe-de-verdad.es" }));
    expect(response.status).toBe(422);
    expect((await response.json()).error).toBe(API_ERRORS.unreachable);
  });

  it.each([
    ["rate_hour", API_ERRORS.rateHour, "3600"],
    ["rate_day", API_ERRORS.rateDay, "86400"],
  ])("aplica el límite %s con 429", async (outcome, message, retry) => {
    rpc.mockResolvedValue({ data: [{ scan_id: null, outcome }], error: null });
    const POST = await loadPost();
    const response = await POST(post({ url: "tuempresa.es" }));
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe(retry);
    expect((await response.json()).error).toBe(message);
  });

  it("exige Turnstile cuando hay clave secreta", async () => {
    setEnv({ TURNSTILE_SECRET_KEY: "secret" });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ success: false }));
    const POST = await loadPost();
    const missing = await POST(post({ url: "tuempresa.es", turnstileToken: "" }));
    expect(missing.status).toBe(403);
    const rejected = await POST(post({ url: "tuempresa.es", turnstileToken: "token" }));
    expect(rejected.status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(rpc).not.toHaveBeenCalled();
    fetchMock.mockRestore();
  });

  it("en producción sin clave de Turnstile rechaza el envío", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const POST = await loadPost();
    const response = await POST(post({ url: "tuempresa.es" }));
    expect(response.status).toBe(403);
  });

  it("devuelve 503 con mensaje claro si falta configuración", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const POST = await loadPost();
    const response = await POST(post({ url: "tuempresa.es" }));
    expect(response.status).toBe(503);
    expect((await response.json()).error).toBe(API_ERRORS.internal);
    errorLog.mockRestore();
  });
});

describe("GET /api/scan/[id]", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    rpc.mockReset();
    setEnv();
  });

  async function get(id: string) {
    vi.resetModules();
    const { GET } = await import("@/app/api/scan/[id]/route");
    return GET(new Request(`https://conforma.test/api/scan/${id}`), { params: Promise.resolve({ id }) });
  }

  const summary = (status: string, extra: Record<string, unknown> = {}) => ({
    data: [
      {
        id: SCAN_ID,
        domain: "tuempresa.es",
        status,
        progress: 45,
        score: null,
        scores_by_area: null,
        error: null,
        created_at: "2026-10-22T10:00:00Z",
        finished_at: null,
        ...extra,
      },
    ],
    error: null,
  });

  it("404 para ids que no son uuid, sin consultar la base de datos", async () => {
    const response = await get("123");
    expect(response.status).toBe(404);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("en curso devuelve el progreso sin hallazgos", async () => {
    rpc.mockResolvedValueOnce(summary("running"));
    const response = await get(SCAN_ID);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ status: "running", progress: 45, topFindings: [] });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("terminado devuelve puntuación y los hallazgos más graves", async () => {
    rpc.mockResolvedValueOnce(summary("done", { progress: 100, score: 62, scores_by_area: { accessibility: 62 } }));
    rpc.mockResolvedValueOnce({
      data: [
        {
          area: "accessibility",
          rule_id: "a11y.image-alt",
          severity: "critical",
          title: "Las imágenes deben tener texto alternativo",
          description: "d",
          legal_basis: "WCAG 2.1 · 1.1.1 (A)",
        },
      ],
      error: null,
    });
    const body = await (await get(SCAN_ID)).json();
    expect(body.score).toBe(62);
    expect(body.scoresByArea).toEqual({ accessibility: 62 });
    expect(body.topFindings[0]).toEqual({
      area: "accessibility",
      ruleId: "a11y.image-alt",
      severity: "critical",
      title: "Las imágenes deben tener texto alternativo",
      description: "d",
      legalBasis: "WCAG 2.1 · 1.1.1 (A)",
    });
    expect(rpc.mock.calls[1]?.[0]).toBe("get_scan_top_findings");
  });

  it("404 si el escaneo no existe", async () => {
    rpc.mockResolvedValueOnce({ data: [], error: null });
    expect((await get(SCAN_ID)).status).toBe(404);
  });
});
