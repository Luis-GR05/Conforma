import type { Finding, ScoresByArea } from "@conforma/core";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { WorkerEnv } from "./env";

export interface ClaimedScan {
  id: string;
  url: string;
  domain: string;
  attempts: number;
}

export interface ScanStore {
  claimNext(): Promise<ClaimedScan | null>;
  setProgress(id: string, progress: number): Promise<void>;
  complete(id: string, result: { score: number; scoresByArea: ScoresByArea; findings: Finding[] }): Promise<void>;
  fail(id: string, message: string): Promise<void>;
  requeueStale(): Promise<number>;
}

function toRow(finding: Finding) {
  return {
    area: finding.area,
    rule_id: finding.ruleId,
    severity: finding.severity,
    title: finding.title,
    description: finding.description,
    legal_basis: finding.legalBasis,
    selector: finding.selector,
    snippet: finding.snippet,
    fix: finding.fix,
  };
}

export function createSupabaseStore(env: WorkerEnv): ScanStore {
  const client: SupabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
    const { data, error } = await client.rpc(fn, args);
    if (error) throw new Error(`${fn}: ${error.message}`);
    return data as T;
  }

  return {
    async claimNext() {
      const rows = await rpc<ClaimedScan[] | null>("claim_next_scan");
      return rows?.[0] ?? null;
    },
    async setProgress(id, progress) {
      await rpc("set_scan_progress", { p_scan_id: id, p_progress: Math.round(progress) });
    },
    async complete(id, result) {
      await rpc("complete_scan", {
        p_scan_id: id,
        p_score: result.score,
        p_scores_by_area: result.scoresByArea,
        p_findings: result.findings.map(toRow),
      });
    },
    async fail(id, message) {
      await rpc("fail_scan", { p_scan_id: id, p_error: message });
    },
    async requeueStale() {
      return rpc<number>("requeue_stale_scans");
    },
  };
}
