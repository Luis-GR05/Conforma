import "server-only";
import {
  scanStatusResponseSchema,
  scoreScan,
  sortBySeverity,
  type Finding,
  type ScanStatus,
  type ScanStatusResponse,
  type ScoredArea,
  type ScoresByArea,
  type Severity,
} from "@conforma/core";
import { randomUUID } from "node:crypto";
import type { CreateScanInput, ScanListItem, ScanRepository } from "../types";
import { CATALOG_RULE_IDS, FINDING_CATALOG, findingFromCatalog } from "./catalog";
import { SEED_SCANS } from "./seed";

const QUEUE_MS = 1500;
const RUN_MS = 12_000;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const LIMIT_PER_HOUR = 5;
const LIMIT_PER_DAY = 20;
const MAX_STORED = 500;
const TOP_FINDINGS = 5;
const ALL_AREAS: ScoredArea[] = ["accessibility", "privacy", "ai", "security"];

type Outcome =
  | { kind: "done"; findings: Finding[]; evaluated: ScoredArea[]; score: number; byArea: ScoresByArea }
  | { kind: "failed"; error: string };

interface StoredScan {
  id: string;
  domain: string;
  sector: string | null;
  ipHash: string | null;
  createdAt: number;
  /** Lo que mostrará al terminar; mientras tanto el estado se deriva del tiempo transcurrido. */
  outcome: Outcome;
  seed: boolean;
}

interface Store {
  scans: Map<string, StoredScan>;
  requestsByIp: Map<string, number[]>;
}

// En desarrollo Next recarga los módulos; guardar el almacén en globalThis evita perder los datos.
const globalStore = globalThis as typeof globalThis & { __conformaMemoryStore?: Store };

function store(): Store {
  globalStore.__conformaMemoryStore ??= createStore();
  return globalStore.__conformaMemoryStore;
}

function createStore(): Store {
  const now = Date.now();
  const scans = new Map<string, StoredScan>();
  for (const seed of SEED_SCANS) {
    const outcome: Outcome =
      seed.outcome.kind === "failed"
        ? seed.outcome
        : finish(seed.outcome.rules.map(findingFromCatalog), seed.outcome.evaluated);
    scans.set(seed.id, {
      id: seed.id,
      domain: seed.domain,
      sector: seed.sector,
      ipHash: null,
      createdAt: now - seed.ageMs,
      outcome,
      seed: true,
    });
  }
  return { scans, requestsByIp: new Map() };
}

function finish(findings: Finding[], evaluated: ScoredArea[]): Outcome {
  const sorted = sortBySeverity(findings);
  const { score, byArea } = scoreScan(sorted, evaluated);
  return { kind: "done", findings: sorted, evaluated, score, byArea };
}

/** Generador pseudoaleatorio con semilla: el mismo dominio da siempre el mismo resultado. */
function seededRandom(text: string): () => number {
  let state = 2166136261;
  for (let i = 0; i < text.length; i++) state = Math.imul(state ^ text.charCodeAt(i), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822507);
    state = Math.imul(state ^ (state >>> 13), 3266489909);
    state ^= state >>> 16;
    return (state >>> 0) / 4294967296;
  };
}

const INCLUDE_CHANCE: Record<Severity, number> = { critical: 0.3, high: 0.45, medium: 0.5, low: 0.5 };

function simulateFindings(domain: string): Finding[] {
  const random = seededRandom(domain);
  const picked = CATALOG_RULE_IDS.filter((id) => random() < INCLUDE_CHANCE[FINDING_CATALOG[id].severity]);
  if (picked.length === 0) picked.push(CATALOG_RULE_IDS[Math.floor(random() * CATALOG_RULE_IDS.length)]!);
  return picked.map(findingFromCatalog);
}

function statusAt(scan: StoredScan, now: number): { status: ScanStatus; progress: number; finishedAt: number | null } {
  const elapsed = now - scan.createdAt;
  if (elapsed < QUEUE_MS) return { status: "queued", progress: 0, finishedAt: null };
  if (elapsed < QUEUE_MS + RUN_MS) {
    const ratio = (elapsed - QUEUE_MS) / RUN_MS;
    // Avance con frenada al final, como un escaneo real que dedica más tiempo a las páginas clave.
    const progress = Math.min(99, Math.round(5 + 94 * (1 - (1 - ratio) ** 2)));
    return { status: "running", progress, finishedAt: null };
  }
  return { status: scan.outcome.kind, progress: 100, finishedAt: scan.createdAt + QUEUE_MS + RUN_MS };
}

function toResponse(scan: StoredScan, now: number): ScanStatusResponse {
  const { status, progress, finishedAt } = statusAt(scan, now);
  const done = status === "done" && scan.outcome.kind === "done" ? scan.outcome : null;
  const failed = status === "failed" && scan.outcome.kind === "failed" ? scan.outcome : null;
  return scanStatusResponseSchema.parse({
    id: scan.id,
    domain: scan.domain,
    status,
    progress,
    score: done?.score ?? null,
    scoresByArea: done?.byArea ?? null,
    error: failed?.error ?? null,
    createdAt: new Date(scan.createdAt).toISOString(),
    finishedAt: finishedAt === null ? null : new Date(finishedAt).toISOString(),
    topFindings: (done?.findings ?? []).slice(0, TOP_FINDINGS).map((f) => ({
      area: f.area,
      ruleId: f.ruleId,
      severity: f.severity,
      title: f.title,
      description: f.description,
      legalBasis: f.legalBasis,
    })),
  });
}

function takeRateSlot(ipHash: string, now: number): "ok" | "rate_hour" | "rate_day" {
  const { requestsByIp } = store();
  const recent = (requestsByIp.get(ipHash) ?? []).filter((t) => now - t < DAY);
  if (recent.length >= LIMIT_PER_DAY) return "rate_day";
  if (recent.filter((t) => now - t < HOUR).length >= LIMIT_PER_HOUR) return "rate_hour";
  recent.push(now);
  requestsByIp.set(ipHash, recent);
  return "ok";
}

function evictOldest() {
  const { scans } = store();
  const removable = [...scans.values()].filter((s) => !s.seed).sort((a, b) => a.createdAt - b.createdAt);
  while (scans.size > MAX_STORED && removable.length) scans.delete(removable.shift()!.id);
}

export const memoryRepository: ScanRepository = {
  async create({ domain, ipHash }: CreateScanInput) {
    const now = Date.now();
    const slot = takeRateSlot(ipHash, now);
    if (slot !== "ok") return { kind: slot };

    const id = randomUUID();
    store().scans.set(id, {
      id,
      domain,
      sector: null,
      ipHash,
      createdAt: now,
      outcome: finish(simulateFindings(domain), ALL_AREAS),
      seed: false,
    });
    evictOldest();
    return { kind: "created", id };
  },

  async status(id) {
    const scan = store().scans.get(id);
    if (!scan) return { kind: "not_found" };
    return { kind: "ok", data: toResponse(scan, Date.now()) };
  },

  async list(limit) {
    const now = Date.now();
    return [...store().scans.values()]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit)
      .map((scan): ScanListItem => {
        const { status } = statusAt(scan, now);
        const findings = status === "done" && scan.outcome.kind === "done" ? scan.outcome.findings : [];
        return {
          id: scan.id,
          domain: scan.domain,
          sector: scan.sector,
          status,
          score: status === "done" && scan.outcome.kind === "done" ? scan.outcome.score : null,
          findings: findings.length,
          critical: findings.filter((f) => f.severity === "critical").length,
          createdAt: new Date(scan.createdAt).toISOString(),
        };
      });
  },
};
