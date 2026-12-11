import { API_ERRORS, scanStatusResponseSchema } from "@conforma/core";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const lookup = vi.fn();
vi.mock("node:dns/promises", () => ({ lookup: (...args: unknown[]) => lookup(...args) }));

const SEED_ID = "6a1f3c2e-8b4d-4f5a-9c7e-1d2b3a4c5e6f";
const FAILED_SEED_ID = "7f3b8d5e-2a6c-4d1f-b9e4-6a8c2d4f1e3b";

function post(body: unknown, ip = "203.0.113.20") {
  return new NextRequest("https://conforma.test/api/scan", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

async function routes() {
  vi.resetModules();
  const { POST } = await import("@/app/api/scan/route");
  const { GET } = await import("@/app/api/scan/[id]/route");
  const get = async (id: string) =>
    GET(new Request(`https://conforma.test/api/scan/${id}`), { params: Promise.resolve({ id }) });
  return { POST, get };
}

describe("modo de ejemplo en memoria", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv("DATA_SOURCE", "memory");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    lookup.mockReset();
    delete (globalThis as { __conformaMemoryStore?: unknown }).__conformaMemoryStore;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sirve los ejemplos precargados sin base de datos", async () => {
    const { get } = await routes();
    const body = scanStatusResponseSchema.parse(await (await get(SEED_ID)).json());
    expect(body.status).toBe("done");
    expect(body.domain).toBe("panaderia-el-sol.ejemplo");
    expect(body.score).toBeGreaterThan(0);
    expect(body.topFindings).toHaveLength(5);
    expect(body.topFindings[0]?.severity).toBe("critical");

    const failed = await (await get(FAILED_SEED_ID)).json();
    expect(failed.status).toBe("failed");
    expect(failed.error).toMatch(/robots\.txt/);
  });

  it("simula un análisis nuevo de la cola al resultado sin resolver DNS", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-11T10:00:00Z"));
    const { POST, get } = await routes();

    const created = await POST(post({ url: "mi-tienda.ejemplo" }));
    expect(created.status).toBe(202);
    const { id } = (await created.json()) as { id: string };
    expect(lookup).not.toHaveBeenCalled();

    expect((await (await get(id)).json()).status).toBe("queued");
    vi.setSystemTime(new Date("2026-12-11T10:00:06Z"));
    const running = await (await get(id)).json();
    expect(running.status).toBe("running");
    expect(running.progress).toBeGreaterThan(5);
    expect(running.progress).toBeLessThan(100);

    vi.setSystemTime(new Date("2026-12-11T10:00:30Z"));
    const done = scanStatusResponseSchema.parse(await (await get(id)).json());
    expect(done.status).toBe("done");
    expect(done.progress).toBe(100);
    expect(done.domain).toBe("mi-tienda.ejemplo");
  });

  it("el mismo dominio da siempre el mismo resultado", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-11T10:00:00Z"));
    const { POST, get } = await routes();
    const a = (await (await POST(post({ url: "repetida.ejemplo" }))).json()) as { id: string };
    const b = (await (await POST(post({ url: "www.repetida.ejemplo" }))).json()) as { id: string };
    vi.setSystemTime(new Date("2026-12-11T10:01:00Z"));
    const first = await (await get(a.id)).json();
    const second = await (await get(b.id)).json();
    expect(first.score).toBe(second.score);
    expect(first.topFindings).toEqual(second.topFindings);
  });

  it("mantiene el límite de 5 análisis por hora y la protección SSRF", async () => {
    const { POST } = await routes();
    for (let i = 0; i < 5; i++) expect((await POST(post({ url: `web${i}.ejemplo` }))).status).toBe(202);
    const limited = await POST(post({ url: "otra.ejemplo" }));
    expect(limited.status).toBe(429);
    expect((await limited.json()).error).toBe(API_ERRORS.rateHour);

    expect((await POST(post({ url: "http://192.168.1.1/" }, "198.51.100.1"))).status).toBeGreaterThanOrEqual(400);
  });

  it("404 para análisis que no existen", async () => {
    const { get } = await routes();
    expect((await get("3f2b8f8e-2f4a-4b8e-9a51-0d2b6f1e7c11")).status).toBe(404);
  });
});
