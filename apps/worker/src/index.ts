import { setTimeout as sleep } from "node:timers/promises";
import { chromium, type Browser } from "playwright";
import { createSupabaseStore } from "./db";
import { loadEnv } from "./env";
import { processScan } from "./process-scan";

const REQUEUE_EVERY_MS = 60_000;
const RECYCLE_BROWSER_AFTER = 50;

function log(message: string, extra: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ t: new Date().toISOString(), msg: message, ...extra }));
}

async function launch(): Promise<Browser> {
  return chromium.launch({ headless: true, args: ["--disable-dev-shm-usage"] });
}

async function main() {
  const env = loadEnv();
  const store = createSupabaseStore(env);
  let browser = await launch();
  let processed = 0;
  let lastRequeue = 0;
  let stopping = false;

  const stop = () => {
    stopping = true;
    log("worker.stopping");
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  log("worker.started", { pollMs: env.WORKER_POLL_INTERVAL_MS, timeoutMs: env.WORKER_SCAN_TIMEOUT_MS });

  while (!stopping) {
    try {
      if (Date.now() - lastRequeue > REQUEUE_EVERY_MS) {
        const requeued = await store.requeueStale();
        if (requeued > 0) log("scan.requeued", { count: requeued });
        lastRequeue = Date.now();
      }

      const job = await store.claimNext();
      if (!job) {
        await sleep(env.WORKER_POLL_INTERVAL_MS);
        continue;
      }

      log("scan.started", { id: job.id, domain: job.domain, attempt: job.attempts });
      if (!browser.isConnected()) browser = await launch();
      await processScan(browser, store, job, {
        timeoutMs: env.WORKER_SCAN_TIMEOUT_MS,
        userAgent: env.WORKER_USER_AGENT,
        net: { allowPrivate: false },
        log,
      });

      processed += 1;
      if (processed % RECYCLE_BROWSER_AFTER === 0) {
        await browser.close().catch(() => undefined);
        browser = await launch();
      }
    } catch (error) {
      log("worker.error", { error: error instanceof Error ? error.message : String(error) });
      await sleep(env.WORKER_POLL_INTERVAL_MS * 2);
    }
  }

  await browser.close().catch(() => undefined);
  log("worker.stopped", { processed });
}

main().catch((error: unknown) => {
  log("worker.fatal", { error: error instanceof Error ? error.message : String(error) });
  process.exit(1);
});
