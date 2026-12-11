import { SEVERITY_LABELS, type Severity } from "@conforma/core";

const STYLES: Record<Severity, string> = {
  critical: "bg-critical-soft text-critical",
  high: "bg-high-soft text-high",
  medium: "bg-medium-soft text-medium",
  low: "bg-low-soft text-low",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-xs font-semibold ${STYLES[severity]}`}>
      <span className="sr-only">Gravedad: </span>
      {SEVERITY_LABELS[severity]}
    </span>
  );
}
