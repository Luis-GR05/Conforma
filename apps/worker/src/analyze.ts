import AxeBuilder from "@axe-core/playwright";
import {
  accessibilityFindings,
  accessibilityStatementFinding,
  WCAG_TAGS,
  type Finding,
  type PageAxeResult,
  type PageLink,
  type ScoredArea,
} from "@conforma/core";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Browser, BrowserContext, Page } from "playwright";
import { SCAN_ERRORS, ScanError } from "./errors";
import { assertPublicTarget, createRequestGuard, type NetPolicy } from "./net";
import { loadRobots, type RobotsRules } from "./robots";

const require = createRequire(import.meta.url);
// axe-core con textos en español: las descripciones de los hallazgos llegan ya traducidas.
const AXE_SOURCE = `${readFileSync(require.resolve("axe-core/axe.min.js"), "utf8")}
;axe.configure({ locale: ${readFileSync(require.resolve("axe-core/locales/es.json"), "utf8")} });`;

const MAX_EXTRA_PAGES = 4;
const NAV_TIMEOUT_MS = 20_000;
const SETTLE_TIMEOUT_MS = 4_000;

const PAGE_KINDS = [
  { kind: "contact", pattern: /contact/i },
  { kind: "privacy", pattern: /privacidad|privacy|protecci[oó]n[-\s]de[-\s]datos|rgpd|gdpr/i },
  { kind: "accessibility", pattern: /accesibilidad|accessibilit/i },
  { kind: "shop", pattern: /tienda|shop|store|productos|cat[aá]logo|reservas?|booking/i },
] as const;

export interface AnalyzeOptions {
  userAgent: string;
  net: NetPolicy;
  signal: AbortSignal;
  onProgress?: (progress: number) => void | Promise<void>;
}

export interface AnalyzeResult {
  finalUrl: string;
  pagesAnalyzed: string[];
  findings: Finding[];
  evaluatedAreas: ScoredArea[];
}

function sameSite(a: URL, b: URL): boolean {
  const strip = (host: string) => host.toLowerCase().replace(/^www\./, "");
  return strip(a.hostname) === strip(b.hostname);
}

/** Elige como mucho una página por tipo (contacto, privacidad, accesibilidad, tienda) dentro del mismo sitio. */
export function pickKeyPages(links: readonly PageLink[], home: URL, robots: RobotsRules): string[] {
  const chosen = new Map<string, string>();
  const homeKey = `${home.origin}${home.pathname}`;
  for (const link of links) {
    let target: URL;
    try {
      target = new URL(link.href, home);
    } catch {
      continue;
    }
    if (target.protocol !== "http:" && target.protocol !== "https:") continue;
    if (!sameSite(target, home)) continue;
    target.hash = "";
    const key = `${target.origin}${target.pathname}`;
    if (key === homeKey || [...chosen.values()].includes(target.toString())) continue;
    if (!robots.isAllowed(target.toString())) continue;

    const haystack = `${link.text} ${decodeURIComponent(target.pathname)}`;
    const kind = PAGE_KINDS.find((k) => !chosen.has(k.kind) && k.pattern.test(haystack));
    if (kind) chosen.set(kind.kind, target.toString());
    if (chosen.size >= MAX_EXTRA_PAGES) break;
  }
  return [...chosen.values()];
}

function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw new ScanError(SCAN_ERRORS.timeout);
}

async function collectLinks(page: Page): Promise<PageLink[]> {
  return page.$$eval("a[href]", (anchors) =>
    anchors.slice(0, 2000).map((a) => ({
      href: (a as HTMLAnchorElement).href,
      text: (a.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 200),
    })),
  );
}

async function runAxe(page: Page): Promise<PageAxeResult> {
  const results = await new AxeBuilder({ page, axeSource: AXE_SOURCE }).withTags([...WCAG_TAGS]).analyze();
  return { url: page.url(), violations: results.violations };
}

async function openPage(context: BrowserContext, url: string, isHome: boolean): Promise<Page> {
  const page = await context.newPage();
  const response = await page.goto(url, { waitUntil: "load", timeout: NAV_TIMEOUT_MS }).catch((cause: unknown) => {
    if (isHome) throw new ScanError(SCAN_ERRORS.unreachable, { cause });
    return null;
  });
  if (isHome) {
    if (!response) throw new ScanError(SCAN_ERRORS.unreachable);
    if (response.status() >= 400) throw new ScanError(SCAN_ERRORS.httpStatus(response.status()));
    const type = response.headers()["content-type"] ?? "";
    if (type && !type.includes("html")) throw new ScanError(SCAN_ERRORS.notHtml);
  }
  await page.waitForLoadState("networkidle", { timeout: SETTLE_TIMEOUT_MS }).catch(() => undefined);
  return page;
}

export async function analyzeSite(browser: Browser, rawUrl: string, options: AnalyzeOptions): Promise<AnalyzeResult> {
  const { signal, net } = options;
  const report = async (value: number) => {
    await options.onProgress?.(value);
  };
  const home = new URL(rawUrl);
  await assertPublicTarget(home, net);

  const robots = await loadRobots(home.origin, options.userAgent);
  if (!robots.isAllowed(home.toString())) throw new ScanError(SCAN_ERRORS.robots);
  await report(10);
  throwIfAborted(signal);

  const isAllowed = createRequestGuard(net);
  const context = await browser.newContext({
    userAgent: options.userAgent,
    locale: "es-ES",
    viewport: { width: 1366, height: 900 },
    serviceWorkers: "block",
    acceptDownloads: false,
  });
  const onAbort = () => void context.close().catch(() => undefined);
  signal.addEventListener("abort", onAbort, { once: true });

  try {
    await context.route("**/*", async (route) => {
      if (await isAllowed(route.request().url())) await route.continue();
      else await route.abort("blockedbyclient");
    });

    const homePage = await openPage(context, home.toString(), true);
    const finalUrl = new URL(homePage.url());
    await assertPublicTarget(finalUrl, net);
    await report(25);
    throwIfAborted(signal);

    const links = await collectLinks(homePage);
    const axeResults: PageAxeResult[] = [await runAxe(homePage)];
    await homePage.close();
    await report(45);

    const extraPages = pickKeyPages(links, finalUrl, robots);
    const allLinks = [...links];
    for (const [index, url] of extraPages.entries()) {
      throwIfAborted(signal);
      const page = await openPage(context, url, false);
      if (page.url() !== "about:blank" && sameSite(new URL(page.url()), finalUrl)) {
        allLinks.push(...(await collectLinks(page)));
        axeResults.push(await runAxe(page));
      }
      await page.close();
      await report(45 + ((index + 1) / extraPages.length) * 45);
    }
    throwIfAborted(signal);

    // Solo cuentan enlaces del propio sitio: un enlace a la declaración de otra web no sirve.
    const ownLinks = allLinks.filter((link) => {
      try {
        return sameSite(new URL(link.href, finalUrl), finalUrl);
      } catch {
        return false;
      }
    });
    const statement = accessibilityStatementFinding(ownLinks);
    return {
      finalUrl: finalUrl.toString(),
      pagesAnalyzed: axeResults.map((r) => r.url),
      findings: [...accessibilityFindings(axeResults), ...(statement ? [statement] : [])],
      evaluatedAreas: ["accessibility"],
    };
  } catch (error) {
    if (signal.aborted) throw new ScanError(SCAN_ERRORS.timeout, { cause: error });
    throw error;
  } finally {
    signal.removeEventListener("abort", onAbort);
    await context.close().catch(() => undefined);
  }
}
