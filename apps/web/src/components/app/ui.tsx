import type { ReactNode } from "react";
import type { Segment } from "@/lib/demo/data";
import { clock, STATUS_LABELS, type Status } from "@/lib/demo/timesheet";
import { StatusDot } from "../ui/status-dot";

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
      <div className="min-w-0">
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem]">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted sm:text-[0.95rem]">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({ title, action, children, className = "", flush = false }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={`card overflow-hidden ${className}`}>
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <h2 className="font-sans text-[0.95rem] font-semibold text-ink">{title}</h2>
          {action}
        </div>
      ) : null}
      <div className={flush ? "" : "p-4 sm:p-5"}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint, tone = "ink" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "ink" | "primary" | "accent" | "critical" }) {
  const color = { ink: "text-ink", primary: "text-primary", accent: "text-accent", critical: "text-critical" }[tone];
  return (
    <div className="card p-4 sm:p-5">
      <p className="text-xs text-muted sm:text-sm">{label}</p>
      <p className={`mt-1.5 font-display text-[2rem] leading-none sm:text-4xl ${color}`}>{value}</p>
      {hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-ink">
      <StatusDot status={status} />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">{children}</p>;
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-surface-muted font-semibold text-ink ${size === "sm" ? "size-8 text-[0.7rem]" : "size-10 text-xs"}`}>
      {initials}
    </span>
  );
}

const BAR = { work: "bg-primary", travel: "bg-accent", pause: "bg-border-strong" } as const;

/** Barra de un día de 06:00 a 22:00 con los tramos de trabajo, viaje y pausa. */
export function DayBar({ segments, at, className = "h-3" }: { segments: readonly Segment[]; at: number; className?: string }) {
  const startDay = 6 * 60;
  const endDay = 22 * 60;
  const pct = (m: number) => ((Math.min(Math.max(m, startDay), endDay) - startDay) / (endDay - startDay)) * 100;
  return (
    <div className={`relative w-full overflow-hidden rounded-full bg-surface-muted ${className}`} role="img" aria-label={describe(segments)}>
      {segments.map((s) => {
        const left = pct(s.start);
        const width = Math.max(pct(s.end ?? at) - left, 0.8);
        return <span key={`${s.kind}-${s.start}`} className={`absolute inset-y-0 ${BAR[s.kind]}`} style={{ left: `${left}%`, width: `${width}%` }} />;
      })}
    </div>
  );
}

function describe(segments: readonly Segment[]): string {
  if (!segments.length) return "Sin fichajes";
  const kind = { work: "trabajo", travel: "desplazamiento", pause: "pausa" } as const;
  return segments.map((s) => `${kind[s.kind]} de ${clock(s.start)} a ${s.end === null ? "ahora" : clock(s.end)}`).join(", ");
}

export function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-primary" />Trabajo</li>
      <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent" />Desplazamiento</li>
      <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-border-strong" />Pausa</li>
    </ul>
  );
}
