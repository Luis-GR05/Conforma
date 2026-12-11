export const AREAS = ["accessibility", "ai", "privacy", "security", "verifactu"] as const;
export type Area = (typeof AREAS)[number];

export const SEVERITIES = ["critical", "high", "medium", "low"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const SCAN_STATUSES = ["queued", "running", "done", "failed"] as const;
export type ScanStatus = (typeof SCAN_STATUSES)[number];

export const AREA_LABELS: Record<Area, string> = {
  accessibility: "Accesibilidad",
  ai: "Inteligencia artificial",
  privacy: "Privacidad y cookies",
  security: "Seguridad básica",
  verifactu: "Verifactu",
};

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: "Crítica",
  high: "Alta",
  medium: "Media",
  low: "Baja",
};

export interface Finding {
  ruleId: string;
  area: Area;
  severity: Severity;
  title: string;
  description: string;
  legalBasis: string;
  selector: string | null;
  snippet: string | null;
  fix: string;
}

export type ScoresByArea = Partial<Record<Area, number>>;

export interface ScanSummary {
  id: string;
  domain: string;
  status: ScanStatus;
  progress: number;
  score: number | null;
  scoresByArea: ScoresByArea | null;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
}
