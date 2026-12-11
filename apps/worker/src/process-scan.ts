import { scoreScan } from "@conforma/core";
import type { Browser } from "playwright";
import { analyzeSite } from "./analyze";
import type { ClaimedScan, ScanStore } from "./db";
import { SCAN_ERRORS, ScanError } from "./errors";
import type { NetPolicy } from "./net";

export interface ProcessOptions {
  timeoutMs: number;
  userAgent: string;
  net: NetPolicy;
  log?: (message: string, extra?: Record<string, unknown>) => void;
}

/** Procesa un escaneo de principio a fin y deja siempre la fila en done o failed. */
export async function processScan(browser: Browser, store: ScanStore, job: ClaimedScan, options: ProcessOptions): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);
  const started = Date.now();

  try {
    const result = await analyzeSite(browser, job.url, {
      userAgent: options.userAgent,
      net: options.net,
      signal: controller.signal,
      onProgress: (progress) => store.setProgress(job.id, progress).catch(() => undefined),
    });
    const { score, byArea } = scoreScan(result.findings, result.evaluatedAreas);
    await store.complete(job.id, { score, scoresByArea: byArea, findings: result.findings });
    options.log?.("scan.done", { id: job.id, ms: Date.now() - started, pages: result.pagesAnalyzed.length, findings: result.findings.length, score });
  } catch (error) {
    const message = error instanceof ScanError ? error.userMessage : SCAN_ERRORS.unexpected;
    options.log?.("scan.failed", {
      id: job.id,
      ms: Date.now() - started,
      reason: message,
      cause: error instanceof Error ? (error.cause instanceof Error ? error.cause.message : error.message) : String(error),
    });
    await store.fail(job.id, message);
  } finally {
    clearTimeout(timer);
  }
}
