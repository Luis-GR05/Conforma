import type { Status } from "@/lib/demo/timesheet";

const COLORS: Record<Status, string> = {
  working: "bg-check",
  travel: "bg-accent",
  pause: "bg-medium",
  off: "bg-border-strong",
  missing: "bg-critical",
  absent: "bg-border",
};

export function StatusDot({ status }: { status: Status }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2 shrink-0 rounded-full ${COLORS[status]} ${status === "working" || status === "travel" ? "pulse-dot" : ""}`}
    />
  );
}
