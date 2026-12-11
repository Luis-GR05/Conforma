import type { Metadata } from "next";
import { DayBar, Legend, PageTitle, Panel, Stat } from "@/components/app/ui";
import { clock, duration } from "@/lib/demo/timesheet";
import { requireViewer } from "@/lib/server/app/session";
import { now, userDays } from "@/lib/server/app/store";
import { dayLabel, memberView, minutesOf, workedMinutes } from "@/lib/server/app/views";

export const metadata: Metadata = { title: "Historial" };

export default async function HistoryPage() {
  const { user } = await requireViewer(["cliente"]);
  const at = now();
  const view = memberView(user);
  const days = userDays(user.id).slice(0, 11);
  const starts = days.map(([, s]) => s[0]?.start).filter((v): v is number => v !== undefined);
  const avgStart = starts.length ? starts.reduce((a, b) => a + b, 0) / starts.length : null;
  const travel = days.reduce((sum, [, s]) => sum + minutesOf(s, ["travel"], 24 * 60), 0);

  return (
    <>
      <PageTitle title="Historial" description="Tus jornadas de los últimos días laborables." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Esta semana" value={duration(view.weekMinutes)} hint={`de ${user.weeklyHours} h pactadas`} tone="primary" />
        <Stat label="Entrada media" value={avgStart === null ? "—" : clock(avgStart)} hint="últimos días" />
        <Stat label="En desplazamiento" value={duration(travel)} hint="cuenta como jornada" tone="accent" />
      </div>

      <Panel title="Días" className="mt-5" flush action={<Legend />}>
        <ul className="divide-y divide-border">
          {days.map(([key, segments]) => {
            const total = workedMinutes(segments, key === days[0]?.[0] ? at : 24 * 60);
            const first = segments[0];
            const last = segments.at(-1);
            return (
              <li key={key} className="px-4 py-3.5 sm:px-5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-ink">{dayLabel(key)}</span>
                  <span className="font-mono text-sm text-ink">{segments.length ? duration(total) : "—"}</span>
                </div>
                <div className="mt-2">
                  <DayBar segments={segments} at={at} className="h-2" />
                </div>
                <p className="mt-1.5 font-mono text-[0.7rem] text-muted">
                  {first ? `${clock(first.start)} – ${last?.end === null ? "en curso" : clock(last?.end ?? first.start)}` : "Sin fichajes"}
                </p>
              </li>
            );
          })}
        </ul>
      </Panel>
    </>
  );
}
