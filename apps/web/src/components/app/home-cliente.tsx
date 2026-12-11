import { MapPinIcon } from "@phosphor-icons/react/dist/ssr";
import type { CityId } from "@/lib/demo/data";
import { clock, duration } from "@/lib/demo/timesheet";
import { ALLOWED_ACTIONS, clockState, now, type User } from "@/lib/server/app/store";
import { memberView } from "@/lib/server/app/views";
import { ClockControls } from "./clock-controls";
import { DayBar, Legend, StatusBadge } from "./ui";

const CENTER_CITY: Record<string, CityId> = { Madrid: "madrid", Valencia: "valencia", Zaragoza: "zaragoza", Sevilla: "sevilla", Bilbao: "bilbao", Barcelona: "barcelona" };
const KIND = { work: "Trabajo", travel: "Desplazamiento", pause: "Pausa" } as const;
const DATE = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" });

/** Pantalla principal del cliente: lo justo para fichar y ver cómo va el día. */
export function ClienteHome({ user }: { user: User }) {
  const view = memberView(user);
  const at = now();
  const state = clockState(view.segments);
  const target = user.weeklyHours * 60;
  const progress = Math.min(view.weekMinutes / target, 1);
  const today = DATE.format(new Date());

  return (
    <div className="mx-auto max-w-xl">
      <p className="text-sm text-muted first-letter:uppercase">{today}</p>
      <h1 className="mt-1 font-sans text-2xl font-semibold tracking-tight text-ink">Hola, {user.name.split(" ")[0]}</h1>

      <section aria-label="Jornada de hoy" className="card mt-5 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <StatusBadge status={view.status} />
          {view.since !== null ? <span className="font-mono text-xs text-muted">desde {clock(view.since)}</span> : null}
        </div>
        <p className="mt-4 font-display text-6xl leading-none text-ink sm:text-7xl" aria-live="polite">
          {duration(view.todayMinutes)}
        </p>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
          <MapPinIcon aria-hidden="true" weight="fill" className="size-4 shrink-0 text-primary" />
          <span className="truncate">{view.place}</span>
        </p>
        <DayBar segments={view.segments} at={at} className="mt-5 h-2.5" />
        <div className="mt-2 flex justify-between font-mono text-[0.7rem] text-muted">
          <span>06:00</span>
          <span>14:00</span>
          <span>22:00</span>
        </div>
      </section>

      <div className="mt-4">
        <ClockControls allowed={ALLOWED_ACTIONS[state]} defaultFrom={CENTER_CITY[user.center ?? ""] ?? "madrid"} />
      </div>

      <section aria-labelledby="semana-title" className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 id="semana-title" className="font-sans text-sm font-semibold text-ink">
            Esta semana
          </h2>
          <span className="font-mono text-xs text-muted">
            {duration(view.weekMinutes)} de {user.weeklyHours} h
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress * 100}%` }} />
        </div>
      </section>

      <section aria-labelledby="hoy-title" className="mt-6">
        <div className="flex items-center justify-between">
          <h2 id="hoy-title" className="font-sans text-sm font-semibold text-ink">
            Fichajes de hoy
          </h2>
          <Legend />
        </div>
        {view.segments.length ? (
          <ol className="mt-3 divide-y divide-border rounded-2xl border border-border bg-surface">
            {[...view.segments].reverse().map((s) => (
              <li key={`${s.kind}-${s.start}`} className="flex items-center gap-3 px-4 py-3">
                <span aria-hidden="true" className={`h-8 w-1 rounded-full ${s.kind === "work" ? "bg-primary" : s.kind === "travel" ? "bg-accent" : "bg-border-strong"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{KIND[s.kind]}</span>
                  <span className="block truncate text-xs text-muted">{s.kind === "travel" && s.km ? `${s.place} · ${s.km} km` : s.place}</span>
                </span>
                <span className="whitespace-nowrap font-mono text-xs text-muted">
                  {clock(s.start)}–{s.end === null ? "ahora" : clock(s.end)}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted">Aún no has fichado hoy.</p>
        )}
      </section>
    </div>
  );
}
