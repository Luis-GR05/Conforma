import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { DayBar, Legend, PageTitle, Panel } from "@/components/app/ui";
import { clock, duration } from "@/lib/demo/timesheet";
import { requireViewer } from "@/lib/server/app/session";
import { companyUsers, daySegments, now, previousWorkdays, todayKey } from "@/lib/server/app/store";
import { shortDayLabel, workedMinutes } from "@/lib/server/app/views";

export const metadata: Metadata = { title: "Jornadas" };

export default async function WorkdaysPage({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const { company } = await requireViewer(["empresa"]);
  if (!company) return null;
  const today = todayKey();
  const options = [today, ...previousWorkdays(9)];
  const requested = (await searchParams).dia;
  const day = requested && options.includes(requested) ? requested : today;
  const at = day === today ? now() : 24 * 60;
  const people = companyUsers(company.id).filter((u) => u.role === "cliente" && u.active);
  const rows = people.map((u) => ({ user: u, segments: daySegments(u.id, day) }));
  const total = rows.reduce((sum, r) => sum + workedMinutes(r.segments, at), 0);

  return (
    <>
      <PageTitle
        title="Jornadas"
        description={`Registro diario de entrada, salida, pausas y desplazamientos. Total del día: ${duration(total)}.`}
        actions={
          <a href={`/app/jornadas/exportar?dia=${day}`} className="btn btn-secondary btn-sm" download>
            <DownloadSimpleIcon aria-hidden="true" weight="bold" className="size-4" />
            Exportar CSV
          </a>
        }
      />

      <nav aria-label="Día" className="-mx-4 mb-5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <ul className="flex gap-2">
          {options.map((key) => (
            <li key={key}>
              <Link
                href={key === today ? "/app/jornadas" : `/app/jornadas?dia=${key}`}
                aria-current={key === day ? "page" : undefined}
                className={`flex min-h-10 items-center whitespace-nowrap rounded-full border px-4 text-sm capitalize ${key === day ? "border-ink bg-ink text-bg" : "border-border bg-surface text-muted hover:text-ink"}`}
              >
                {key === today ? "Hoy" : shortDayLabel(key)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Panel flush title="Línea de tiempo" action={<Legend />}>
        <div className="hidden px-5 pt-3 sm:grid sm:grid-cols-[11rem_1fr_6rem] sm:gap-4">
          <span />
          <div className="flex justify-between font-mono text-[0.7rem] text-muted">
            {["06:00", "10:00", "14:00", "18:00", "22:00"].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          <span />
        </div>
        <ul className="divide-y divide-border">
          {rows.map(({ user, segments }) => {
            const first = segments[0];
            const last = segments.at(-1);
            return (
              <li key={user.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[11rem_1fr_6rem] sm:items-center sm:gap-4 sm:px-5">
                <div className="flex items-baseline justify-between gap-2 sm:block">
                  <Link href={`/app/equipo/${user.id}`} className="block truncate text-sm font-medium text-ink hover:underline">
                    {user.name}
                  </Link>
                  <span className="font-mono text-[0.7rem] text-muted">
                    {first ? `${clock(first.start)}–${last?.end === null ? "ahora" : clock(last?.end ?? first.start)}` : user.absence ? "Vacaciones" : "Sin fichajes"}
                  </span>
                </div>
                <DayBar segments={segments} at={at} className="h-3" />
                <span className="text-right font-mono text-sm text-ink">{segments.length ? duration(workedMinutes(segments, at)) : "—"}</span>
              </li>
            );
          })}
        </ul>
      </Panel>
      <p className="mt-4 text-xs text-muted">El registro de jornada se conserva 4 años y queda a disposición de la plantilla y de la Inspección de Trabajo.</p>
    </>
  );
}
