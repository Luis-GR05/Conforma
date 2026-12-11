"use client";

import {
  ArrowLeftIcon,
  BellIcon,
  AirplaneIcon,
  CalendarIcon,
  CarProfileIcon,
  ClockIcon,
  DownloadSimpleIcon,
  HouseIcon,
  MapTrifoldIcon,
  PathIcon,
  TrainIcon,
  TruckIcon,
  UsersThreeIcon,
  type Icon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CITIES, DEMO_COMPANY, MODE_LABELS, type CityId, type TravelMode } from "@/lib/demo/data";
import { clock, duration, hoursLabel, STATUS_LABELS, travelProgress, type Alert, type EmployeeView } from "@/lib/demo/timesheet";
import type { DemoSnapshot } from "@/lib/server/demo/store";
import { Wordmark } from "../logo";
import { PhoneClock } from "../ui/phone-clock";
import { RouteMap, type MapRoute } from "../ui/route-map";
import { StatusDot } from "../ui/status-dot";

const NAV: readonly { icon: Icon; label: string; href: string }[] = [
  { icon: HouseIcon, label: "Hoy", href: "#hoy" },
  { icon: ClockIcon, label: "Jornadas", href: "#jornadas" },
  { icon: UsersThreeIcon, label: "Equipo", href: "#equipo" },
  { icon: PathIcon, label: "Desplazamientos", href: "#viajes" },
];

const DAY_START = 7 * 60;
const DAY_END = 20 * 60;
const pct = (m: number) => `${((Math.min(Math.max(m, DAY_START), DAY_END) - DAY_START) / (DAY_END - DAY_START)) * 100}%`;

const BAR_COLOR = { work: "bg-primary", travel: "bg-accent", pause: "bg-border-strong" } as const;
const ALERT_TONE: Record<Alert["tone"], string> = {
  critical: "bg-critical",
  medium: "bg-medium",
  accent: "bg-accent",
};

export function Dashboard({ initial }: { initial: DemoSnapshot }) {
  const [data, setData] = useState(initial);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/demo/fichaje", { cache: "no-store" });
    if (response.ok) setData((await response.json()) as DemoSnapshot);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => void refresh(), 20_000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const routes: MapRoute[] = data.trips.map((t, i) => ({
    id: `${t.employee}-${i}`,
    from: t.from,
    to: t.to,
    progress: t.end === null ? travelProgress(t.start, t.km, data.now) : null,
  }));
  const activeCities = [
    ...new Set(
      data.employees
        .filter((e) => e.status === "working" || e.status === "pause")
        .map((e) => cityOf(e))
        .filter((c): c is CityId => c !== null),
    ),
  ];

  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="hidden border-r border-border bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <Wordmark className="h-5 w-auto" />
        </div>
        <nav aria-label="Panel" className="mt-2 space-y-0.5 px-3">
          {NAV.map(({ icon: NavIcon, label, href }, index) => (
            <a
              key={label}
              href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${index === 0 ? "bg-surface-muted font-medium text-ink" : "text-muted hover:bg-surface-muted hover:text-ink"}`}
            >
              <NavIcon aria-hidden="true" weight={index === 0 ? "fill" : "regular"} className="size-4" />
              {label}
            </a>
          ))}
        </nav>
        <div className="mt-auto p-4">
          <div className="rounded-xl border border-border bg-surface-muted p-4 text-xs text-muted">
            <p className="font-medium text-ink">Estás en la demo</p>
            <p className="mt-1">Los datos son de ejemplo y se guardan en memoria.</p>
            <Link href="/" className="mt-3 flex items-center gap-1 font-medium text-primary hover:underline">
              <ArrowLeftIcon aria-hidden="true" className="size-3" />
              Volver a la web
            </Link>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-bg/85 px-5 py-3 backdrop-blur sm:px-8">
          <Link href="/" aria-label="Volver a la web" className="grid size-8 place-items-center rounded-lg border border-border text-muted lg:hidden">
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
          </Link>
          <div>
            <p className="text-xs text-muted">{DEMO_COMPANY}</p>
            <h1 className="font-sans text-base font-semibold text-ink">Hoy, jueves</h1>
          </div>
          <span className="ml-auto hidden items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-muted sm:flex">
            <span aria-hidden="true" className="pulse-dot size-1.5 rounded-full bg-check" />
            En directo · {clock(data.now)}
          </span>
          <button type="button" onClick={() => exportCsv(data)} className="btn btn-ink min-h-9 px-4 py-2 text-sm">
            <DownloadSimpleIcon aria-hidden="true" weight="bold" className="size-4" />
            <span className="hidden sm:inline">Exportar registro</span>
          </button>
        </header>

        <main id="hoy" className="space-y-5 px-5 py-6 sm:px-8">
          <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi label="En jornada ahora" value={`${data.kpis.active}`} hint={`de ${data.kpis.total} personas`} />
            <Kpi label="En desplazamiento" value={`${data.kpis.travelling}`} hint="trayectos abiertos" accent />
            <Kpi label="Horas esta semana" value={`${data.kpis.weekHours} h`} hint="todo el equipo" />
            <Kpi label="Kilómetros hoy" value={`${data.kpis.kmToday}`} hint="trayectos cerrados" />
          </dl>

          <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <section aria-labelledby="mapa-title" className="card flex flex-col overflow-hidden">
              <SectionTitle id="mapa-title" icon={MapTrifoldIcon} title="Dónde está el equipo" />
              <div className="relative flex-1 border-t border-border bg-surface-muted/40">
                <div aria-hidden="true" className="topo absolute inset-0 opacity-[0.07]" />
                <RouteMap routes={routes} active={activeCities} className="relative h-full max-h-[640px] w-full p-4 pb-10" />
                <ul className="absolute bottom-3 left-4 flex gap-4 text-xs text-muted">
                  <li className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-primary" />Trayecto hecho</li>
                  <li className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-accent" />En curso</li>
                </ul>
              </div>
            </section>

            <div className="space-y-5">
              <section aria-labelledby="avisos-title" className="card">
                <SectionTitle id="avisos-title" icon={BellIcon} title="Avisos" count={data.alerts.length} />
                <ul className="divide-y divide-border border-t border-border">
                  {data.alerts.map((alert) => (
                    <li key={alert.id} className="flex gap-3 px-5 py-3.5">
                      <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${ALERT_TONE[alert.tone]}`} />
                      <div>
                        <p className="text-sm font-medium text-ink">{alert.title}</p>
                        <p className="text-xs text-muted">{alert.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="fichar-demo-title" className="card p-5">
                <h2 id="fichar-demo-title" className="font-sans text-sm font-semibold text-ink">
                  Ficha como si fueras del equipo
                </h2>
                <p className="mt-1 text-xs text-muted">Aparecerás el primero en la tabla y en la línea de tiempo.</p>
                <PhoneClock onChange={() => void refresh()} className="mt-5 w-[300px]" />
              </section>
            </div>
          </div>

          <section id="jornadas" aria-labelledby="jornadas-title" className="card overflow-hidden">
            <SectionTitle id="jornadas-title" icon={ClockIcon} title="Jornada de hoy">
              <ul className="ml-auto hidden gap-4 text-xs text-muted sm:flex">
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-primary" />Trabajo</li>
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent" />Desplazamiento</li>
                <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-border-strong" />Pausa</li>
              </ul>
            </SectionTitle>
            <div className="overflow-x-auto border-t border-border">
              <div className="min-w-[720px] px-5 py-4">
                <div className="relative ml-40 h-5 text-[0.7rem] text-muted">
                  {[8, 10, 12, 14, 16, 18].map((h) => (
                    <span key={h} className="absolute -translate-x-1/2 font-mono" style={{ left: pct(h * 60) }}>
                      {String(h).padStart(2, "0")}:00
                    </span>
                  ))}
                </div>
                <ul className="space-y-2">
                  {data.employees.map((e) => (
                    <li key={e.id} className="flex items-center">
                      <span className={`w-40 shrink-0 truncate pr-3 text-sm ${e.isYou ? "font-semibold text-primary" : "text-ink"}`}>{e.name}</span>
                      <div className="relative h-7 flex-1 rounded-md bg-surface-muted">
                        {e.segments.map((s) => (
                          <span
                            key={`${s.kind}-${s.start}`}
                            title={`${s.place} · ${clock(s.start)}–${s.end === null ? "ahora" : clock(s.end)}`}
                            className={`absolute inset-y-1 rounded ${BAR_COLOR[s.kind]} ${s.end === null ? "opacity-80" : ""}`}
                            style={{ left: pct(s.start), width: `calc(${pct(s.end ?? data.now)} - ${pct(s.start)})`, minWidth: 3 }}
                          />
                        ))}
                        {e.status === "absent" ? <span className="absolute inset-0 grid place-items-center text-[0.7rem] text-muted">Vacaciones</span> : null}
                        <span aria-hidden="true" className="absolute inset-y-0 w-px bg-critical/60" style={{ left: pct(data.now) }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <section id="equipo" aria-labelledby="equipo-title" className="card overflow-hidden">
              <SectionTitle id="equipo-title" icon={UsersThreeIcon} title="Equipo" />
              <div className="overflow-x-auto border-t border-border">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="text-xs text-muted">
                    <tr className="border-b border-border">
                      <th scope="col" className="px-5 py-2.5 font-medium">Persona</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Estado</th>
                      <th scope="col" className="px-3 py-2.5 font-medium">Dónde</th>
                      <th scope="col" className="px-3 py-2.5 text-right font-medium">Hoy</th>
                      <th scope="col" className="px-5 py-2.5 text-right font-medium">Semana</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.employees.map((e) => (
                      <TeamRow key={e.id} e={e} />
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="viajes" aria-labelledby="viajes-title" className="card overflow-hidden">
              <SectionTitle id="viajes-title" icon={CarProfileIcon} title="Desplazamientos de la semana" />
              <ul className="divide-y divide-border border-t border-border">
                {[
                  ...data.trips.map((t) => ({ ...t, day: "Hoy", minutes: t.end === null ? null : t.end - t.start })),
                  ...data.pastTrips,
                ].map((t, i) => (
                  <li key={`${t.employee}-${i}`} className="flex items-center gap-3 px-5 py-3">
                    <ModeIcon mode={t.mode} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink">
                        {CITIES[t.from].name} → {CITIES[t.to].name}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {t.employee} · {MODE_LABELS[t.mode]} · {t.day}
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <p className="text-ink">{t.km} km</p>
                      <p className="text-muted">{t.minutes === null ? "en curso" : duration(t.minutes)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <p className="flex items-center justify-center gap-2 pb-4 text-xs text-muted">
            <CalendarIcon aria-hidden="true" className="size-3.5" />
            El registro guarda cada fichaje y cada corrección durante 4 años.
          </p>
        </main>
      </div>
    </div>
  );
}

const MODE_ICONS: Record<TravelMode, Icon> = { coche: CarProfileIcon, tren: TrainIcon, avion: AirplaneIcon, furgoneta: TruckIcon };

function ModeIcon({ mode }: { mode: TravelMode }) {
  const ModeGlyph = MODE_ICONS[mode];
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
      <ModeGlyph aria-hidden="true" weight="fill" className="size-4" />
    </span>
  );
}

function cityOf(e: EmployeeView): CityId | null {
  const text = e.place.toLowerCase();
  const found = (Object.keys(CITIES) as CityId[]).find((id) => text.includes(CITIES[id].name.toLowerCase()));
  return found ?? null;
}

function Kpi({ label, value, hint, accent = false }: { label: string; value: string; hint: string; accent?: boolean }) {
  return (
    <div className="card p-5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`mt-2 font-display text-4xl ${accent ? "text-accent" : "text-ink"}`}>{value}</dd>
      <dd className="mt-1 text-xs text-muted">{hint}</dd>
    </div>
  );
}

function SectionTitle({ id, icon: TitleIcon, title, count, children }: { id: string; icon: Icon; title: string; count?: number; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 px-5 py-4">
      <TitleIcon aria-hidden="true" weight="duotone" className="size-4 text-muted" />
      <h2 id={id} className="font-sans text-sm font-semibold text-ink">
        {title}
      </h2>
      {count !== undefined ? <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs text-muted">{count}</span> : null}
      {children}
    </div>
  );
}

function TeamRow({ e }: { e: EmployeeView }) {
  const over = e.weekHours > e.weeklyHours;
  return (
    <tr className={e.isYou ? "bg-primary-soft/40" : undefined}>
      <td className="px-5 py-3">
        <div className="flex items-center gap-3">
          <span className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${e.isYou ? "bg-primary text-on-primary" : "bg-surface-muted text-ink"}`}>
            {e.isYou ? "TÚ" : e.initials}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{e.name}</p>
            <p className="truncate text-xs text-muted">{e.role}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3">
        <span className="flex items-center gap-2 whitespace-nowrap text-ink">
          <StatusDot status={e.status} />
          {STATUS_LABELS[e.status]}
        </span>
        {e.since !== null ? <span className="ml-4 font-mono text-xs text-muted">desde {clock(e.since)}</span> : null}
      </td>
      <td className="max-w-48 truncate px-3 py-3 text-muted">{e.place}</td>
      <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-ink">{duration(e.workedToday + e.travelToday)}</td>
      <td className={`whitespace-nowrap px-5 py-3 text-right font-mono ${over ? "text-medium" : "text-muted"}`}>{hoursLabel(e.weekHours)}</td>
    </tr>
  );
}

/** Genera el registro del día en CSV, con separador «;» para que Excel lo abra bien en español. */
function exportCsv(data: DemoSnapshot) {
  const rows = [["Empleado", "Tipo", "Inicio", "Fin", "Lugar", "Km"]];
  const kind = { work: "Trabajo", travel: "Desplazamiento", pause: "Pausa" } as const;
  for (const e of data.employees) {
    for (const s of e.segments) {
      rows.push([e.name, kind[s.kind], clock(s.start), s.end === null ? "" : clock(s.end), s.place, s.km ? String(s.km) : ""]);
    }
  }
  const csv = "﻿" + rows.map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "registro-jornada-demo.csv";
  link.click();
  URL.revokeObjectURL(url);
}
