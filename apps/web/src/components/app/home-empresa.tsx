import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { clock, duration } from "@/lib/demo/timesheet";
import type { Company } from "@/lib/server/app/store";
import { teamOf } from "@/lib/server/app/views";
import { Avatar, Empty, PageTitle, Panel, Stat, StatusBadge } from "./ui";

/** Inicio de la empresa: quién está trabajando ahora y qué requiere atención. Nada más. */
export function EmpresaHome({ company }: { company: Company }) {
  const team = teamOf(company.id).filter((m) => m.user.active);
  const onShift = team.filter((m) => m.status === "working" || m.status === "pause" || m.status === "travel");
  const travelling = team.filter((m) => m.status === "travel");
  const missing = team.filter((m) => m.status === "missing");
  const overtime = team.filter((m) => m.weekMinutes > m.user.weeklyHours * 60);
  const hoursToday = team.reduce((sum, m) => sum + m.todayMinutes, 0);

  const alerts = [
    ...missing.map((m) => ({ id: `${m.user.id}-m`, tone: "bg-critical", title: `${m.user.name} no ha fichado la entrada`, href: `/app/equipo/${m.user.id}` })),
    ...overtime.map((m) => ({ id: `${m.user.id}-o`, tone: "bg-medium", title: `${m.user.name} lleva ${duration(m.weekMinutes)} esta semana`, href: `/app/equipo/${m.user.id}` })),
  ];

  return (
    <>
      <PageTitle title="Hoy" description={`${company.name} · ${team.length} personas`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="En jornada" value={onShift.length} hint={`de ${team.length}`} tone="primary" />
        <Stat label="De viaje" value={travelling.length} hint="ahora mismo" tone="accent" />
        <Stat label="Sin fichar" value={missing.length} hint="con turno previsto" tone={missing.length ? "critical" : "ink"} />
        <Stat label="Horas hoy" value={Math.round(hoursToday / 60)} hint="entre todo el equipo" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Panel
          title="Trabajando ahora"
          flush
          action={
            <Link href="/app/equipo" className="flex items-center gap-1 text-sm text-primary hover:underline">
              Equipo
              <ArrowRightIcon aria-hidden="true" className="size-3.5" />
            </Link>
          }
        >
          {onShift.length ? (
            <ul className="divide-y divide-border">
              {onShift.map((m) => (
                <li key={m.user.id}>
                  <Link href={`/app/equipo/${m.user.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted/60 sm:px-5">
                    <Avatar name={m.user.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{m.user.name}</span>
                      <span className="block truncate text-xs text-muted">{m.place}</span>
                    </span>
                    <span className="text-right">
                      <StatusBadge status={m.status} />
                      <span className="block font-mono text-[0.7rem] text-muted">{m.since !== null ? `desde ${clock(m.since)}` : ""}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <Empty>Nadie ha fichado todavía.</Empty>
            </div>
          )}
        </Panel>

        <Panel title="Avisos" flush>
          {alerts.length ? (
            <ul className="divide-y divide-border">
              {alerts.map((a) => (
                <li key={a.id}>
                  <Link href={a.href} className="flex items-start gap-3 px-4 py-3 text-sm text-ink hover:bg-surface-muted/60 sm:px-5">
                    <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${a.tone}`} />
                    {a.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <Empty>Todo en orden.</Empty>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
