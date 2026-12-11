import type { ScanStatus, ScanStatusResponse } from "@conforma/core";

export interface CreateScanInput {
  url: string;
  domain: string;
  ipHash: string;
}

export type CreateScanOutcome =
  | { kind: "created"; id: string }
  | { kind: "rate_hour" }
  | { kind: "rate_day" }
  | { kind: "error" };

export type ScanStatusResult =
  | { kind: "ok"; data: ScanStatusResponse }
  | { kind: "not_found" }
  | { kind: "error" };

/** Fila del listado de análisis de ejemplo. */
export interface ScanListItem {
  id: string;
  domain: string;
  sector: string | null;
  status: ScanStatus;
  score: number | null;
  findings: number;
  critical: number;
  createdAt: string;
}

/** Acceso a los escaneos, independiente de dónde se guarden. */
export interface ScanRepository {
  create(input: CreateScanInput): Promise<CreateScanOutcome>;
  status(id: string): Promise<ScanStatusResult>;
  list(limit: number): Promise<ScanListItem[]>;
}
