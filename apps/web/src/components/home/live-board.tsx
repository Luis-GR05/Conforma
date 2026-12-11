import { CarProfileIcon, MapPinIcon } from "@phosphor-icons/react/dist/ssr";
import { DEMO_COMPANY, DEMO_NOW, EMPLOYEES } from "@/lib/demo/data";
import { clock, duration, STATUS_LABELS, travelProgress, tripsOf, viewEmployee } from "@/lib/demo/timesheet";
import { RouteMap, type MapRoute } from "../ui/route-map";
import { StatusDot } from "../ui/status-dot";

/** Panel en directo de la portada: mapa de rutas y estado del equipo a mediodía. */
export function LiveBoard() {
  const team = EMPLOYEES.map((e) => viewEmployee(e, DEMO_NOW));
  const routes: MapRoute[] = tripsOf(team).map((t, i) => ({
    id: `${t.employee}-${i}`,
    from: t.from,
    to: t.to,
    progress: t.end === null ? travelProgress(t.start, t.km, DEMO_NOW) : null,
  }));
  const visible = team.filter((e) => e.status !== "absent").slice(0, 6);

  return (
    <div className="relative">
      <div className="relative overflow-hidden rounded-[24px] border border-border bg-surface shadow-lift">
        <div className="flex items-center gap-3 border-b border-border px-5 py-3">
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
            <span className="size-2.5 rounded-full bg-border" />
          </div>
          <p className="text-sm font-medium text-ink">{DEMO_COMPANY}</p>
          <span className="ml-auto flex items-center gap-2 text-xs text-muted">
            <span aria-hidden="true" className="pulse-dot size-1.5 rounded-full bg-check" />
            En directo · {clock(DEMO_NOW)}
          </span>
        </div>

        <div className="grid lg:grid-cols-[1.25fr_1fr]">
          <div className="relative border-b border-border bg-surface-muted/40 lg:border-b-0 lg:border-r">
            <div aria-hidden="true" className="topo absolute inset-0 opacity-[0.07]" />
            <RouteMap routes={routes} active={["valencia", "huesca", "bilbao", "cordoba"]} className="relative h-auto w-full p-4" />
          </div>

          <ul className="divide-y divide-border">
            {visible.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-muted text-xs font-semibold text-ink">{e.initials}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{e.name}</p>
                  <p className="truncate text-xs text-muted">{e.place}</p>
                </div>
                <div className="text-right">
                  <p className="flex items-center justify-end gap-1.5 text-xs font-medium text-ink">
                    <StatusDot status={e.status} />
                    {STATUS_LABELS[e.status]}
                  </p>
                  <p className="mt-0.5 font-mono text-[0.7rem] text-muted">{duration(e.workedToday + e.travelToday)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div aria-hidden="true" className="float-y absolute -left-4 top-24 hidden w-64 rounded-2xl border border-border bg-surface/95 p-4 shadow-lift backdrop-blur md:block lg:-left-10">
        <p className="flex items-center gap-2 text-xs text-muted">
          <span className="grid size-6 place-items-center rounded-full bg-primary-soft text-primary">
            <MapPinIcon weight="fill" className="size-3.5" />
          </span>
          Fichaje · 11:50
        </p>
        <p className="mt-2 text-sm font-medium text-ink">Laura ha vuelto al trabajo</p>
        <p className="text-xs text-muted">Grupo Lumen · Valencia</p>
      </div>

      <div
        aria-hidden="true"
        className="float-y absolute -bottom-8 left-[30%] hidden w-72 rounded-2xl border border-border bg-surface/95 p-4 shadow-lift backdrop-blur [animation-delay:-3s] md:block"
      >
        <p className="flex items-center gap-2 text-xs text-muted">
          <span className="grid size-6 place-items-center rounded-full bg-accent-soft text-accent">
            <CarProfileIcon weight="fill" className="size-3.5" />
          </span>
          Desplazamiento en curso
        </p>
        <p className="mt-2 text-sm font-medium text-ink">Marta Ruiz · Madrid → Toledo</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full w-[68%] rounded-full bg-accent" />
        </div>
        <p className="mt-1.5 flex justify-between font-mono text-[0.7rem] text-muted">
          <span>49 de 72 km</span>
          <span>1 h 00 min</span>
        </p>
      </div>
    </div>
  );
}
