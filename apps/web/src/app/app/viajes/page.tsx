import { AirplaneIcon, CarProfileIcon, TrainIcon, TruckIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { Empty, PageTitle, Panel, Stat } from "@/components/app/ui";
import { CITIES, MODE_LABELS, type TravelMode } from "@/lib/demo/data";
import { duration } from "@/lib/demo/timesheet";
import { requireViewer } from "@/lib/server/app/session";
import { companyUsers } from "@/lib/server/app/store";
import { dayLabel, tripsOf } from "@/lib/server/app/views";

export const metadata: Metadata = { title: "Viajes" };

const MODE_ICON = { coche: CarProfileIcon, tren: TrainIcon, avion: AirplaneIcon, furgoneta: TruckIcon } as const;

export default async function TripsPage() {
  const { user } = await requireViewer(["cliente", "empresa"]);
  const people = user.role === "empresa" && user.companyId ? companyUsers(user.companyId).filter((u) => u.role === "cliente") : [user];
  const trips = tripsOf(people);
  const km = trips.reduce((sum, t) => sum + t.km, 0);
  const minutes = trips.reduce((sum, t) => sum + (t.minutes ?? 0), 0);
  const open = trips.filter((t) => t.minutes === null).length;
  const isCompany = user.role === "empresa";

  return (
    <>
      <PageTitle title="Viajes" description={isCompany ? "Desplazamientos del equipo en las dos últimas semanas." : "Tus desplazamientos de las dos últimas semanas."} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Kilómetros" value={km.toLocaleString("es-ES")} hint="en trayectos registrados" />
        <Stat label="Trayectos" value={trips.length} hint={open ? `${open} en curso` : "todos cerrados"} tone="accent" />
        <Stat label="Tiempo de viaje" value={duration(minutes)} hint="cuenta como jornada" />
        <Stat label="Media por viaje" value={trips.length ? `${Math.round(km / trips.length)} km` : "—"} />
      </div>

      <Panel title="Trayectos" flush className="mt-5">
        {trips.length ? (
          <ul className="divide-y divide-border">
            {trips.map((t, i) => {
              const ModeIcon = MODE_ICON[t.mode as TravelMode];
              return (
                <li key={`${t.userId}-${t.day}-${i}`} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                    <ModeIcon aria-hidden="true" weight="fill" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">
                      {CITIES[t.from].name} → {CITIES[t.to].name}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {isCompany ? `${t.employee} · ` : ""}
                      {MODE_LABELS[t.mode]} · {dayLabel(t.day)}
                    </span>
                  </span>
                  <span className="text-right font-mono text-xs">
                    <span className="block text-ink">{t.km} km</span>
                    <span className="block text-muted">{t.minutes === null ? "en curso" : duration(t.minutes)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-5">
            <Empty>No hay desplazamientos registrados.</Empty>
          </div>
        )}
      </Panel>
    </>
  );
}
