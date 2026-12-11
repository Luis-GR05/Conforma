import { CITIES, type CityId, type Employee, type Segment, type TravelMode } from "./data";

export type Status = "working" | "travel" | "pause" | "off" | "missing" | "absent";

export const STATUS_LABELS: Record<Status, string> = {
  working: "Trabajando",
  travel: "En desplazamiento",
  pause: "En pausa",
  off: "Fuera de jornada",
  missing: "Sin fichar",
  absent: "Vacaciones",
};

export interface EmployeeView {
  id: string;
  name: string;
  initials: string;
  role: string;
  base: string;
  status: Status;
  place: string;
  /** Inicio del tramo actual, en minutos desde medianoche. */
  since: number | null;
  workedToday: number;
  travelToday: number;
  kmToday: number;
  weekHours: number;
  weeklyHours: number;
  segments: Segment[];
  isYou: boolean;
}

export interface Trip {
  employee: string;
  from: CityId;
  to: CityId;
  mode: TravelMode;
  km: number;
  start: number;
  end: number | null;
}

export interface Alert {
  id: string;
  tone: "critical" | "medium" | "accent";
  title: string;
  detail: string;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

function minutesIn(segments: readonly Segment[], kind: Segment["kind"], now: number): number {
  return segments
    .filter((s) => s.kind === kind)
    .reduce((sum, s) => sum + Math.max(0, Math.min(s.end ?? now, now) - s.start), 0);
}

export function viewEmployee(employee: Employee, now: number, isYou = false): EmployeeView {
  const segments = employee.today.filter((s) => s.start <= now);
  const open = segments.find((s) => s.end === null || s.end > now) ?? null;
  const last = segments.at(-1) ?? null;

  let status: Status;
  if (employee.absence) status = "absent";
  else if (open) status = open.kind === "work" ? "working" : open.kind;
  else if (segments.length === 0) status = employee.expectedStart !== undefined && now > employee.expectedStart ? "missing" : "off";
  else status = "off";

  const workedToday = minutesIn(segments, "work", now);
  const travelToday = minutesIn(segments, "travel", now);
  const kmToday = segments.reduce((sum, s) => sum + (s.kind === "travel" && s.end !== null && s.end <= now ? (s.km ?? 0) : 0), 0);

  return {
    id: employee.id,
    name: employee.name,
    initials: initials(employee.name),
    role: employee.role,
    base: CITIES[employee.base].name,
    status,
    place: open?.place ?? (status === "absent" ? "Hasta el lunes" : status === "missing" ? "Entrada prevista 09:00" : (last?.place ?? "—")),
    since: open?.start ?? null,
    workedToday,
    travelToday,
    kmToday,
    // El tiempo de desplazamiento por trabajo cuenta como jornada.
    weekHours: employee.previousDays.reduce((a, b) => a + b, 0) + (workedToday + travelToday) / 60,
    weeklyHours: employee.weeklyHours,
    segments,
    isYou,
  };
}

export function tripsOf(employees: readonly EmployeeView[]): Trip[] {
  return employees.flatMap((e) =>
    e.segments
      .filter((s) => s.kind === "travel" && s.from && s.to && s.mode)
      .map((s) => ({ employee: e.name, from: s.from!, to: s.to!, mode: s.mode!, km: s.km ?? 0, start: s.start, end: s.end })),
  );
}

export function alertsOf(employees: readonly EmployeeView[]): Alert[] {
  const alerts: Alert[] = [];
  for (const e of employees) {
    if (e.status === "missing") {
      alerts.push({ id: `${e.id}-missing`, tone: "critical", title: `${e.name} no ha fichado la entrada`, detail: "Turno previsto a las 09:00" });
    }
    if (e.status === "pause" && e.since !== null) {
      alerts.push({ id: `${e.id}-pause`, tone: "accent", title: `${e.name} está en pausa`, detail: `Desde las ${clock(e.since)}` });
    }
  }
  alerts.push({ id: "javier-overtime", tone: "medium", title: "Javier Ortega superó las 10 h el martes", detail: "Revisa la compensación de horas extra" });
  return alerts;
}

export function clock(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function duration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const hours = Math.floor(m / 60);
  const rest = m % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")} min`;
}

export function hoursLabel(hours: number): string {
  return `${hours.toLocaleString("es-ES", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} h`;
}

/** Progreso estimado de un trayecto abierto, a unos 80 km/h. */
export function travelProgress(start: number, km: number, now: number): number {
  return Math.min(0.92, (now - start) / Math.max(km * 0.75, 20));
}
