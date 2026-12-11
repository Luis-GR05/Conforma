import type { Area, Finding, ScoresByArea, Severity } from "./types";

export const SEVERITY_PENALTY: Record<Severity, number> = {
  critical: 30,
  high: 15,
  medium: 6,
  low: 2,
};

/** Peso de cada área en la puntuación global. Verifactu no puntúa: se evalúa con cuestionario. */
export const AREA_WEIGHT: Record<Exclude<Area, "verifactu">, number> = {
  accessibility: 0.35,
  privacy: 0.3,
  ai: 0.2,
  security: 0.15,
};

export type ScoredArea = keyof typeof AREA_WEIGHT;

export const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export function sortBySeverity<T extends { severity: Severity }>(findings: readonly T[]): T[] {
  return [...findings].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

export function scoreArea(findings: readonly Pick<Finding, "severity">[]): number {
  const penalty = findings.reduce((sum, f) => sum + SEVERITY_PENALTY[f.severity], 0);
  return Math.max(0, Math.min(100, 100 - penalty));
}

export interface ScanScore {
  score: number;
  byArea: ScoresByArea;
}

/**
 * Puntúa solo las áreas evaluadas; un área sin hallazgos vale 100.
 * La global es la media ponderada de las áreas evaluadas, renormalizando los pesos.
 */
export function scoreScan(findings: readonly Pick<Finding, "area" | "severity">[], evaluated: readonly ScoredArea[]): ScanScore {
  const areas = [...new Set(evaluated)];
  if (areas.length === 0) return { score: 100, byArea: {} };

  const byArea: ScoresByArea = {};
  let weighted = 0;
  let totalWeight = 0;
  for (const area of areas) {
    const areaScore = scoreArea(findings.filter((f) => f.area === area));
    byArea[area] = areaScore;
    weighted += areaScore * AREA_WEIGHT[area];
    totalWeight += AREA_WEIGHT[area];
  }
  return { score: Math.round(weighted / totalWeight), byArea };
}
