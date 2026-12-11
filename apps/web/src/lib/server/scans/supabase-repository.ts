import "server-only";
import { scanStatusResponseSchema, type ScanStatusResponse } from "@conforma/core";
import { supabaseAdmin, supabaseAnon } from "../supabase";
import type { ScanRepository } from "./types";

interface SummaryRow {
  id: string;
  domain: string;
  status: ScanStatusResponse["status"];
  progress: number;
  score: number | null;
  scores_by_area: Record<string, number> | null;
  error: string | null;
  created_at: string;
  finished_at: string | null;
}

interface TopFindingRow {
  area: string;
  rule_id: string;
  severity: string;
  title: string;
  description: string;
  legal_basis: string;
}

export const supabaseRepository: ScanRepository = {
  async create({ url, domain, ipHash }) {
    const { data, error } = await supabaseAdmin().rpc("create_scan", {
      p_url: url,
      p_domain: domain,
      p_ip_hash: ipHash,
    });
    if (error) {
      console.error("[scans] create_scan:", error.message);
      return { kind: "error" };
    }
    const row = (data as { scan_id: string | null; outcome: string }[] | null)?.[0];
    if (row?.outcome === "rate_hour") return { kind: "rate_hour" };
    if (row?.outcome === "rate_day") return { kind: "rate_day" };
    if (!row?.scan_id) return { kind: "error" };
    return { kind: "created", id: row.scan_id };
  },

  async status(id) {
    try {
      const client = supabaseAnon();
      const summary = await client.rpc("get_scan_summary", { p_scan_id: id });
      if (summary.error) throw new Error(summary.error.message);
      const row = (summary.data as SummaryRow[] | null)?.[0];
      if (!row) return { kind: "not_found" };

      let top: TopFindingRow[] = [];
      if (row.status === "done") {
        const findings = await client.rpc("get_scan_top_findings", { p_scan_id: id, p_limit: 5 });
        if (findings.error) throw new Error(findings.error.message);
        top = (findings.data as TopFindingRow[] | null) ?? [];
      }

      const data = scanStatusResponseSchema.parse({
        id: row.id,
        domain: row.domain,
        status: row.status,
        progress: row.progress,
        score: row.score,
        scoresByArea: row.scores_by_area,
        error: row.error,
        createdAt: row.created_at,
        finishedAt: row.finished_at,
        topFindings: top.map((f) => ({
          area: f.area,
          ruleId: f.rule_id,
          severity: f.severity,
          title: f.title,
          description: f.description,
          legalBasis: f.legal_basis,
        })),
      });
      return { kind: "ok", data };
    } catch (cause) {
      console.error("[scans] status:", cause instanceof Error ? cause.message : cause);
      return { kind: "error" };
    }
  },

  // La clave anónima no puede listar escaneos (RLS): el listado público solo existe en memoria.
  async list() {
    return [];
  },
};
