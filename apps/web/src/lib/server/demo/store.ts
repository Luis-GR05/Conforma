import "server-only";
import { DEMO_NOW, EMPLOYEES, PAST_TRIPS, type Employee, type Segment } from "@/lib/demo/data";
import { alertsOf, tripsOf, viewEmployee, type Alert, type EmployeeView, type Status, type Trip } from "@/lib/demo/timesheet";

export const CLOCK_ACTIONS = ["entrada", "pausa", "reanudar", "desplazamiento", "llegada", "salida"] as const;
export type ClockAction = (typeof CLOCK_ACTIONS)[number];

/** Qué acciones admite cada estado: no se puede pausar sin haber entrado, ni salir dos veces. */
const ALLOWED: Record<Status, readonly ClockAction[]> = {
  off: ["entrada"],
  missing: ["entrada"],
  working: ["salida", "pausa", "desplazamiento"],
  pause: ["reanudar"],
  travel: ["llegada"],
  absent: [],
};

interface DemoState {
  startedAt: number;
  you: Segment[];
}

// En desarrollo Next recarga módulos; el estado vive en globalThis para no perderlo.
const g = globalThis as typeof globalThis & { __conformaDemo?: DemoState };

function state(): DemoState {
  g.__conformaDemo ??= { startedAt: Date.now(), you: [] };
  return g.__conformaDemo;
}

/** Reloj de la demo: arranca a las 12:40 y avanza al ritmo real. */
export function demoClock(): number {
  const elapsed = Math.floor((Date.now() - state().startedAt) / 60_000);
  return Math.min(DEMO_NOW + elapsed, 23 * 60 + 59);
}

function youEmployee(): Employee {
  return {
    id: "tu",
    name: "Tú (demo)",
    role: "Prueba a fichar",
    base: "madrid",
    weeklyHours: 40,
    previousDays: [8, 8.1, 7.9],
    today: state().you,
  };
}

export interface DemoSnapshot {
  now: number;
  employees: EmployeeView[];
  you: EmployeeView;
  allowed: readonly ClockAction[];
  trips: Trip[];
  pastTrips: typeof PAST_TRIPS;
  alerts: Alert[];
  kpis: { active: number; travelling: number; total: number; weekHours: number; kmToday: number };
}

export function snapshot(): DemoSnapshot {
  const now = demoClock();
  const you = viewEmployee(youEmployee(), now, true);
  const team = EMPLOYEES.map((e) => viewEmployee(e, now));
  const employees = [you, ...team];
  return {
    now,
    employees,
    you,
    allowed: ALLOWED[you.status],
    trips: tripsOf(employees),
    pastTrips: PAST_TRIPS,
    alerts: alertsOf(team),
    kpis: {
      active: employees.filter((e) => e.status === "working" || e.status === "travel" || e.status === "pause").length,
      travelling: employees.filter((e) => e.status === "travel").length,
      total: employees.length,
      weekHours: Math.round(employees.reduce((sum, e) => sum + e.weekHours, 0)),
      kmToday: employees.reduce((sum, e) => sum + e.kmToday, 0),
    },
  };
}

export type ClockResult = { ok: true; snapshot: DemoSnapshot } | { ok: false; error: string };

/** Registra un fichaje del usuario de la demo. */
export function clockIn(action: ClockAction): ClockResult {
  const now = demoClock();
  const current = viewEmployee(youEmployee(), now, true);
  if (!ALLOWED[current.status].includes(action)) {
    return { ok: false, error: "Esa acción no está disponible ahora mismo." };
  }

  const segments = state().you;
  const open = segments.find((s) => s.end === null);
  if (open) open.end = now;

  switch (action) {
    case "entrada":
    case "reanudar":
    case "llegada":
      segments.push({ kind: "work", start: now, end: null, place: action === "llegada" ? "Cliente · Valencia" : "Oficina · Madrid" });
      break;
    case "pausa":
      segments.push({ kind: "pause", start: now, end: null, place: "Pausa" });
      break;
    case "desplazamiento":
      segments.push({ kind: "travel", start: now, end: null, place: "A-3 Madrid–Valencia", from: "madrid", to: "valencia", mode: "coche", km: 356 });
      break;
    case "salida":
      break;
  }
  return { ok: true, snapshot: snapshot() };
}

export function resetDemo() {
  g.__conformaDemo = { startedAt: Date.now(), you: [] };
}
