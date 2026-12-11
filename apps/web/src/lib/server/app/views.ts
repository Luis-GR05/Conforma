import "server-only";
import type { CityId, Segment, TravelMode } from "@/lib/demo/data";
import type { Status } from "@/lib/demo/timesheet";
import { companyUsers, daySegments, now, previousWorkdays, todayKey, userDays, type User } from "./store";

/** Minutos de un tipo de tramo, cortando los abiertos en la hora actual. */
export function minutesOf(segments: readonly Segment[], kinds: readonly Segment["kind"][], at: number): number {
  return segments
    .filter((s) => kinds.includes(s.kind))
    .reduce((sum, s) => sum + Math.max(0, Math.min(s.end ?? at, at) - s.start), 0);
}

/** Jornada efectiva: trabajo más desplazamientos por trabajo. */
export function workedMinutes(segments: readonly Segment[], at: number): number {
  return minutesOf(segments, ["work", "travel"], at);
}

export interface MemberView {
  user: User;
  status: Status;
  place: string;
  since: number | null;
  todayMinutes: number;
  weekMinutes: number;
  segments: Segment[];
}

export function statusOf(user: User, segments: readonly Segment[], at: number): Status {
  if (user.absence) return "absent";
  const open = segments.find((s) => s.end === null);
  if (open) return open.kind === "work" ? "working" : open.kind;
  if (segments.length === 0 && user.expectedStart !== null && at > user.expectedStart) return "missing";
  return "off";
}

/** Días de la semana en curso anteriores a hoy (lunes incluido). */
export function weekDays(): string[] {
  const today = new Date();
  const weekday = (today.getDay() + 6) % 7; // lunes = 0
  return previousWorkdays(10).filter((key) => {
    const diff = (today.getTime() - new Date(`${key}T12:00:00`).getTime()) / 86_400_000;
    return diff <= weekday + 0.5;
  });
}

export function memberView(user: User): MemberView {
  const at = now();
  const segments = daySegments(user.id);
  const open = segments.find((s) => s.end === null);
  const last = segments.at(-1);
  const status = statusOf(user, segments, at);
  const todayMinutes = workedMinutes(segments, at);
  const pastWeek = weekDays().reduce((sum, key) => sum + workedMinutes(daySegments(user.id, key), 24 * 60), 0);
  return {
    user,
    status,
    place: open?.place ?? (status === "absent" ? "De vacaciones" : status === "missing" ? "Sin fichar la entrada" : (last?.place ?? "Sin fichajes hoy")),
    since: open?.start ?? null,
    todayMinutes,
    weekMinutes: pastWeek + todayMinutes,
    segments,
  };
}

export function teamOf(companyId: string): MemberView[] {
  return companyUsers(companyId)
    .filter((u) => u.role === "cliente")
    .map(memberView)
    .sort((a, b) => Number(b.user.active) - Number(a.user.active) || a.user.name.localeCompare(b.user.name, "es"));
}

export interface TripRow {
  userId: string;
  employee: string;
  day: string;
  from: CityId;
  to: CityId;
  mode: TravelMode;
  km: number;
  minutes: number | null;
  start: number;
}

export function tripsOf(users: readonly User[], days = 10): TripRow[] {
  const keys = new Set([todayKey(), ...previousWorkdays(days)]);
  const rows: TripRow[] = [];
  for (const user of users) {
    for (const [key, segments] of userDays(user.id)) {
      if (!keys.has(key)) continue;
      for (const s of segments) {
        if (s.kind !== "travel" || !s.from || !s.to || !s.mode) continue;
        rows.push({
          userId: user.id,
          employee: user.name,
          day: key,
          from: s.from,
          to: s.to,
          mode: s.mode,
          km: s.km ?? 0,
          minutes: s.end === null ? (key === todayKey() ? null : 0) : s.end - s.start,
          start: s.start,
        });
      }
    }
  }
  return rows.sort((a, b) => (a.day === b.day ? b.start - a.start : a.day < b.day ? 1 : -1));
}

const DAY_FORMAT = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" });
const SHORT_DAY = new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric" });

export function dayLabel(key: string): string {
  if (key === todayKey()) return "Hoy";
  const label = DAY_FORMAT.format(new Date(`${key}T12:00:00`));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function shortDayLabel(key: string): string {
  return SHORT_DAY.format(new Date(`${key}T12:00:00`));
}
