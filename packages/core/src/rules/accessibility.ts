import type { Finding, Severity } from "../types";

/** Subconjunto estable del resultado de axe-core que usamos; evita depender de axe en core. */
export interface AxeNodeLike {
  target: readonly unknown[];
  html: string;
  failureSummary?: string | undefined;
}

export interface AxeViolationLike {
  id: string;
  impact?: string | null | undefined;
  tags: readonly string[];
  help: string;
  description: string;
  helpUrl: string;
  nodes: readonly AxeNodeLike[];
}

export interface PageAxeResult {
  url: string;
  violations: readonly AxeViolationLike[];
}

export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] as const;

const IMPACT_TO_SEVERITY: Record<string, Severity> = {
  critical: "critical",
  serious: "high",
  moderate: "medium",
  minor: "low",
};

const SNIPPET_MAX = 300;

export function truncateSnippet(html: string, max = SNIPPET_MAX): string {
  const compact = html.replace(/\s+/g, " ").trim();
  return compact.length > max ? `${compact.slice(0, max - 1)}…` : compact;
}

function wcagCriteria(tags: readonly string[]): string[] {
  return tags
    .map((tag) => /^wcag(\d)(\d)(\d{1,2})$/.exec(tag))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match) => `${match[1]}.${match[2]}.${match[3]}`);
}

function wcagLevel(tags: readonly string[]): "A" | "AA" | null {
  if (tags.includes("wcag2a") || tags.includes("wcag21a")) return "A";
  if (tags.includes("wcag2aa") || tags.includes("wcag21aa")) return "AA";
  return null;
}

export function legalBasisFor(tags: readonly string[]): string {
  const criteria = wcagCriteria(tags);
  const level = wcagLevel(tags);
  const wcag = criteria.length
    ? `WCAG 2.1 · ${criteria.join(", ")}${level ? ` (${level})` : ""}`
    : `WCAG 2.1${level ? ` nivel ${level}` : ""}`;
  return `${wcag} · Ley 11/2023 y UNE-EN 301 549`;
}

function cleanFailureSummary(summary: string | undefined): string | null {
  if (!summary) return null;
  const lines = summary
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length ? lines.join(" ") : null;
}

function pluralize(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Agrupa las violaciones de axe por regla en todas las páginas: un hallazgo por regla. */
export function accessibilityFindings(pages: readonly PageAxeResult[]): Finding[] {
  const byRule = new Map<string, { violation: AxeViolationLike; nodes: AxeNodeLike[]; pages: Set<string> }>();

  for (const page of pages) {
    for (const violation of page.violations) {
      if (!violation.tags.some((tag) => (WCAG_TAGS as readonly string[]).includes(tag))) continue;
      const entry = byRule.get(violation.id) ?? { violation, nodes: [], pages: new Set<string>() };
      entry.nodes.push(...violation.nodes);
      entry.pages.add(page.url);
      byRule.set(violation.id, entry);
    }
  }

  return [...byRule.values()].map(({ violation, nodes, pages: pageSet }) => {
    const first = nodes[0];
    const severity = IMPACT_TO_SEVERITY[violation.impact ?? ""] ?? "medium";
    const scope = `Afecta a ${pluralize(nodes.length, "elemento", "elementos")} en ${pluralize(pageSet.size, "página", "páginas")}.`;
    const fixDetail = cleanFailureSummary(first?.failureSummary);
    return {
      ruleId: `a11y.${violation.id}`,
      area: "accessibility",
      severity,
      title: violation.help,
      description: `${violation.description} ${scope}`,
      legalBasis: legalBasisFor(violation.tags),
      selector: first ? first.target.map(String).join(" ") : null,
      snippet: first ? truncateSnippet(first.html) : null,
      fix: fixDetail ? `${fixDetail} Guía: ${violation.helpUrl}` : `Consulta la guía de corrección: ${violation.helpUrl}`,
    } satisfies Finding;
  });
}

export interface PageLink {
  href: string;
  text: string;
}

const STATEMENT_PATTERN = /accesibilidad|accessibilit|accesibilitat|irisgarritasun/i;

/** Hallazgo si ninguna página enlaza a una declaración de accesibilidad. */
export function accessibilityStatementFinding(links: readonly PageLink[]): Finding | null {
  const found = links.some((link) => STATEMENT_PATTERN.test(link.text) || STATEMENT_PATTERN.test(link.href));
  if (found) return null;
  return {
    ruleId: "a11y.statement-missing",
    area: "accessibility",
    severity: "high",
    title: "No hay enlace a una declaración de accesibilidad",
    description:
      "No hemos encontrado ningún enlace a una declaración de accesibilidad en las páginas analizadas. Las empresas obligadas por la Ley 11/2023 deben informar de cómo cumplen los requisitos de accesibilidad.",
    legalBasis: "Ley 11/2023 · Directiva (UE) 2019/882, anexo V",
    selector: null,
    snippet: null,
    fix: "Publica una página de declaración de accesibilidad (situación de cumplimiento, contenido no accesible y vía de contacto) y enlázala desde el pie de todas las páginas.",
  };
}
