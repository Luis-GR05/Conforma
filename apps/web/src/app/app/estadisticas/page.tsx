import type { Metadata } from "next";
import { PageTitle, Panel, Stat } from "@/components/app/ui";
import { MODE_LABELS, type TravelMode } from "@/lib/demo/data";
import { clock, duration } from "@/lib/demo/timesheet";
import { requireViewer } from "@/lib/server/app/session";
import { companyUsers, daySegments, previousWorkdays } from "@/lib/server/app/store";
import { teamOf, tripsOf } from "@/lib/server/app/views";

export const metadata: Metadata = { title: "Estadísticas" };

export default async function StatsPage() {
  const { company } = await requireViewer(["empresa"]);
  if (!company) return null;
  const team = teamOf(company.id).filter((m) => m.user.active && !m.user.absence);
  const people = companyUsers(company.id).filter((u) => u.role === "cliente");
  const week = team.reduce((sum, m) => sum + m.weekMinutes, 0);
  const overtime = team.reduce((sum, m) => sum + Math.max(0, m.weekMinutes - m.user.weeklyHours * 60), 0);
  const trips = tripsOf(people);
  const km = trips.reduce((sum, t) => sum + t.km, 0);
  const byMode = (Object.keys(MODE_LABELS) as TravelMode[]).map((mode) => ({ mode, km: trips.filter((t) => t.mode === mode).reduce((s, t) => s + t.km, 0) }));
  const maxMode = Math.max(...byMode.map((m) => m.km), 1);

  // Entradas de los últimos 10 días laborables: media y retrasos frente a las 09:15.
  const starts = people.flatMap((u) => previousWorkdays(10).map((key) => daySegments(u.id, key)[0]?.start).filter((v): v is number => v !== undefined));
  const avgStart = starts.length ? starts.reduce((a, b) => a + b, 0) / starts.length : null;
  const late = starts.filter((s) => s > 9 * 60 + 15).length;

  const maxWeek = Math.max(...team.map((m) => Math.max(m.weekMinutes, m.user.weeklyHours * 60)), 1);

  return (
    <>
      <PageTitle title="Estadísticas" description="Semana en curso y últimos diez días laborables." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Horas esta semana" value={Math.round(week / 60)} hint="todo el equipo" />
        <Stat label="Horas extra" value={duration(overtime)} hint="sobre la jornada pactada" tone={overtime ? "critical" : "ink"} />
        <Stat label="Kilómetros" value={km.toLocaleString("es-ES")} hint={`${trips.length} trayectos`} tone="accent" />
        <Stat label="Entrada media" value={avgStart === null ? "—" : clock(avgStart)} hint={`${late} entradas después de las 09:15`} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Horas por persona esta semana">
          <ul className="space-y-3.5">
            {team.map((m) => {
              const target = m.user.weeklyHours * 60;
              const over = m.weekMinutes > target;
              return (
                <li key={m.user.id}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate text-ink">{m.user.name}</span>
                    <span className={`font-mono text-xs ${over ? "text-critical" : "text-muted"}`}>
                      {duration(m.weekMinutes)} / {m.user.weeklyHours} h
                    </span>
                  </div>
                  <div className="relative mt-1.5 h-2 rounded-full bg-surface-muted">
                    <div className={`h-full rounded-full ${over ? "bg-critical" : "bg-primary"}`} style={{ width: `${(m.weekMinutes / maxWeek) * 100}%` }} />
                    <span aria-hidden="true" className="absolute -top-1 h-4 w-px bg-ink/40" style={{ left: `${(target / maxWeek) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="Kilómetros por medio de transporte">
          <ul className="space-y-3.5">
            {byMode.map(({ mode, km: value }) => (
              <li key={mode}>
                <div className="flex justify-between text-sm">
                  <span className="text-ink">{MODE_LABELS[mode]}</span>
                  <span className="font-mono text-xs text-muted">{value.toLocaleString("es-ES")} km</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-surface-muted">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(value / maxMode) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
