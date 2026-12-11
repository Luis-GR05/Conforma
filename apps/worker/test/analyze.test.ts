import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { analyzeSite, pickKeyPages } from "../src/analyze";
import type { ClaimedScan, ScanStore } from "../src/db";
import { SCAN_ERRORS, ScanError } from "../src/errors";
import { processScan } from "../src/process-scan";

const UA = "ConformaBot/test";

const PAGES: Record<string, string> = {
  "/": `<!doctype html><html><head><title>Café de prueba</title></head><body>
    <header><a href="/"><img src="/logo.png"></a></header>
    <main><h1>Bienvenidos</h1>
      <form><input type="email"><button>Enviar</button></form>
      <a href="/contacto">Contacto</a>
      <a href="/politica-de-privacidad">Privacidad</a>
      <a href="/blog">Blog</a>
      <a href="mailto:hola@x.es">Escríbenos</a>
      <a href="https://otra-web.example/accesibilidad">Externa</a>
    </main></body></html>`,
  "/contacto": `<!doctype html><html lang="es"><head><title>Contacto</title></head><body><main>
    <h1>Contacto</h1><button></button></main></body></html>`,
  "/politica-de-privacidad": `<!doctype html><html lang="es"><head><title>Privacidad</title></head><body><main><h1>Privacidad</h1></main></body></html>`,
  "/lenta": `<!doctype html><html lang="es"><head><title>Lenta</title></head><body><main><h1>Lenta</h1></main></body></html>`,
};

let server: Server;
let base: string;
let browser: Browser;
let robotsTxt = "User-agent: *\nDisallow: /politica-de-privacidad\n";

beforeAll(async () => {
  server = createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0] ?? "/";
    if (path === "/robots.txt") {
      res.writeHead(200, { "content-type": "text/plain" }).end(robotsTxt);
      return;
    }
    if (path === "/logo.png") {
      res.writeHead(200, { "content-type": "image/png" }).end(Buffer.alloc(0));
      return;
    }
    const html = PAGES[path];
    if (!html) {
      res.writeHead(404, { "content-type": "text/html" }).end("<!doctype html><title>404</title>");
      return;
    }
    const send = () => res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html);
    if (path === "/lenta") setTimeout(send, 3000);
    else send();
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  browser = await chromium.launch();
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await new Promise((resolve) => server?.close(resolve));
});

const local = { allowPrivate: true };
const signal = () => new AbortController().signal;

describe("analyzeSite", () => {
  it("analiza la portada y las páginas clave permitidas, con textos en español", async () => {
    const progress: number[] = [];
    const result = await analyzeSite(browser, `${base}/`, {
      userAgent: UA,
      net: local,
      signal: signal(),
      onProgress: (p) => void progress.push(p),
    });

    expect(result.pagesAnalyzed).toEqual([`${base}/`, `${base}/contacto`]);
    const ids = result.findings.map((f) => f.ruleId);
    expect(ids).toEqual(
      expect.arrayContaining([
        "a11y.image-alt",
        "a11y.link-name",
        "a11y.label",
        "a11y.html-has-lang",
        "a11y.button-name",
        "a11y.statement-missing",
      ]),
    );

    const alt = result.findings.find((f) => f.ruleId === "a11y.image-alt");
    expect(alt?.title).toMatch(/imágenes/i);
    expect(alt?.selector).toBeTruthy();
    expect(alt?.snippet).toContain("<img");
    expect(alt?.legalBasis).toContain("1.1.1");
    expect(result.findings.find((f) => f.ruleId === "a11y.button-name")?.description).toContain("1 página");

    expect(progress.at(-1)).toBe(90);
    expect(progress).toEqual([...progress].sort((a, b) => a - b));
  }, 60_000);

  it("se detiene si robots.txt prohíbe la portada", async () => {
    robotsTxt = "User-agent: *\nDisallow: /\n";
    try {
      await expect(analyzeSite(browser, `${base}/`, { userAgent: UA, net: local, signal: signal() })).rejects.toThrow(
        SCAN_ERRORS.robots,
      );
    } finally {
      robotsTxt = "User-agent: *\nDisallow: /politica-de-privacidad\n";
    }
  }, 30_000);

  it("con la política pública rechaza destinos internos", async () => {
    await expect(
      analyzeSite(browser, `${base}/`, { userAgent: UA, net: { allowPrivate: false }, signal: signal() }),
    ).rejects.toBeInstanceOf(ScanError);
  });

  it("devuelve error legible si la portada responde con 404", async () => {
    await expect(analyzeSite(browser, `${base}/no-existe`, { userAgent: UA, net: local, signal: signal() })).rejects.toThrow(
      SCAN_ERRORS.httpStatus(404),
    );
  }, 30_000);
});

describe("processScan", () => {
  function memoryStore() {
    const events: { type: string; payload: unknown }[] = [];
    const store: ScanStore = {
      claimNext: async () => null,
      setProgress: async (_id, progress) => void events.push({ type: "progress", payload: progress }),
      complete: async (_id, result) => void events.push({ type: "complete", payload: result }),
      fail: async (_id, message) => void events.push({ type: "fail", payload: message }),
      requeueStale: async () => 0,
    };
    return { store, events };
  }

  const job = (url: string): ClaimedScan => ({ id: "00000000-0000-4000-8000-000000000001", url, domain: "127.0.0.1", attempts: 1 });

  it("puntúa y guarda el resultado", async () => {
    const { store, events } = memoryStore();
    await processScan(browser, store, job(`${base}/`), { timeoutMs: 45_000, userAgent: UA, net: local });
    const complete = events.find((e) => e.type === "complete")?.payload as { score: number; scoresByArea: Record<string, number> };
    expect(complete.score).toBeGreaterThanOrEqual(0);
    expect(complete.score).toBeLessThan(100);
    expect(complete.scoresByArea).toEqual({ accessibility: complete.score });
    expect(events.some((e) => e.type === "fail")).toBe(false);
  }, 60_000);

  it("marca como fallido con mensaje claro si supera el tiempo máximo", async () => {
    const { store, events } = memoryStore();
    await processScan(browser, store, job(`${base}/lenta`), { timeoutMs: 1_000, userAgent: UA, net: local });
    expect(events.find((e) => e.type === "fail")?.payload).toBe(SCAN_ERRORS.timeout);
  }, 30_000);
});

describe("pickKeyPages", () => {
  const home = new URL("https://www.tienda.es/");
  const allowAll = { isAllowed: () => true };

  it("elige una página por tipo, del mismo sitio, sin repetir la portada", () => {
    const pages = pickKeyPages(
      [
        { href: "https://www.tienda.es/", text: "Inicio" },
        { href: "https://tienda.es/contacto", text: "Contacto" },
        { href: "https://www.tienda.es/contacta-con-nosotros", text: "Contacta" },
        { href: "https://www.tienda.es/legal/privacy-policy", text: "Política" },
        { href: "https://www.tienda.es/accesibilidad#top", text: "Declaración" },
        { href: "https://www.tienda.es/productos", text: "Catálogo" },
        { href: "https://otra.es/tienda", text: "Tienda" },
      ],
      home,
      allowAll,
    );
    expect(pages).toEqual([
      "https://tienda.es/contacto",
      "https://www.tienda.es/legal/privacy-policy",
      "https://www.tienda.es/accesibilidad",
      "https://www.tienda.es/productos",
    ]);
  });

  it("respeta robots.txt", () => {
    const pages = pickKeyPages([{ href: "/contacto", text: "Contacto" }], home, { isAllowed: () => false });
    expect(pages).toEqual([]);
  });
});
