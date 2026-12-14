import "server-only";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { CITIES, EMPLOYEES, PAST_TRIPS, type CityId, type Segment, type TravelMode } from "@/lib/demo/data";
import { demoClock } from "../demo/store";

/**
 * Almacén de la aplicación en memoria: empresas, usuarios, sesiones y fichajes.
 * Sirve para ver la app completa sin base de datos; al reiniciar el servidor vuelve a los datos de ejemplo.
 */

export type Role = "admin" | "empresa" | "cliente";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrador",
  empresa: "Empresa",
  cliente: "Cliente",
};

export type PlanId = "basico" | "ruta" | "corporativo";

export const PLANS: Record<PlanId, { label: string; seats: number | null; travel: boolean }> = {
  basico: { label: "Básico", seats: 10, travel: false },
  ruta: { label: "En ruta", seats: 50, travel: true },
  corporativo: { label: "Corporativo", seats: null, travel: true },
};

export interface Company {
  id: string;
  name: string;
  taxId: string;
  plan: PlanId;
  /** Centros o divisiones en que el administrador reparte la empresa. */
  centers: string[];
  active: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  companyId: string | null;
  role: Role;
  name: string;
  email: string;
  passwordHash: string;
  jobTitle: string;
  center: string | null;
  weeklyHours: number;
  /** Hora de entrada prevista en minutos, para avisar de fichajes olvidados. */
  expectedStart: number | null;
  absence: "vacaciones" | "baja" | null;
  active: boolean;
}

/** Fichajes por usuario y día (AAAA-MM-DD). */
type Timesheets = Map<string, Map<string, Segment[]>>;

interface Session {
  userId: string;
  expiresAt: number;
}

/** Última posición que envía la app nativa mientras la jornada está abierta. */
export interface Position {
  lat: number;
  lng: number;
  accuracy: number;
  /** Milisegundos desde 1970, según el GPS del móvil. */
  at: number;
}

interface AppState {
  companies: Company[];
  users: User[];
  sheets: Timesheets;
  positions: Map<string, Position>;
  sessions: Map<string, Session>;
  loginAttempts: Map<string, number[]>;
}

/** Cuentas de ejemplo; solo existen en el modo sin base de datos. */
export const DEMO_ACCOUNTS: Record<Role, { email: string; password: string; name: string }> = {
  admin: { email: "admin@conforma.example", password: "demo-admin-2026", name: "Irene Vidal" },
  empresa: { email: "rrhh@nexosistemas.example", password: "demo-empresa-2026", name: "Carmen Rubio" },
  cliente: { email: "laura@nexosistemas.example", password: "demo-cliente-2026", name: "Laura Méndez" },
};

export const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

// ---------------------------------------------------------------------------
// Contraseñas

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

// ---------------------------------------------------------------------------
// Fechas

export function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayKey(): string {
  return dayKey(new Date());
}

/** Los últimos `count` días laborables anteriores a hoy, del más reciente al más antiguo. */
export function previousWorkdays(count: number, from = new Date()): string[] {
  const days: string[] = [];
  const cursor = new Date(from);
  while (days.length < count) {
    cursor.setDate(cursor.getDate() - 1);
    const weekday = cursor.getDay();
    if (weekday !== 0 && weekday !== 6) days.push(dayKey(cursor));
  }
  return days;
}

// ---------------------------------------------------------------------------
// Datos de ejemplo

const BASE_PLACE: Record<CityId, string> = {
  madrid: "Oficina · Madrid",
  valencia: "Oficina · Valencia",
  barcelona: "Oficina · Barcelona",
  zaragoza: "Nave · Zaragoza",
  huesca: "Cliente · Huesca",
  toledo: "Cliente · Toledo",
  sevilla: "Oficina · Sevilla",
  cordoba: "Cliente · Córdoba",
  bilbao: "Teletrabajo · Bilbao",
  alicante: "Cliente · Alicante",
};

/** Pequeña variación determinista para que los días anteriores no sean todos iguales. */
function jitter(seed: string, spread: number): number {
  let h = 0;
  for (const char of seed) h = (h * 31 + char.charCodeAt(0)) | 0;
  return (Math.abs(h) % (spread * 2 + 1)) - spread;
}

function pastDay(seed: string, base: CityId, hours: number, trip?: { from: CityId; to: CityId; mode: TravelMode; km: number; minutes: number }): Segment[] {
  if (hours <= 0) return [];
  const start = 8 * 60 + jitter(seed, 25);
  const total = Math.round(hours * 60);
  const pauseAt = start + Math.round(total * 0.55);
  const segments: Segment[] = [];
  let cursor = start;
  if (trip) {
    segments.push({ kind: "travel", start: cursor, end: cursor + trip.minutes, place: "Desplazamiento", from: trip.from, to: trip.to, mode: trip.mode, km: trip.km });
    cursor += trip.minutes;
  }
  const place = trip ? BASE_PLACE[trip.to] : BASE_PLACE[base];
  segments.push({ kind: "work", start: cursor, end: pauseAt, place });
  const pause = 30 + Math.abs(jitter(`${seed}p`, 15));
  segments.push({ kind: "pause", start: pauseAt, end: pauseAt + pause, place: "Pausa" });
  segments.push({ kind: "work", start: pauseAt + pause, end: start + total + pause, place });
  return segments;
}

const DAY_INDEX: Record<string, number> = { Miércoles: 0, Martes: 1, Lunes: 2 };

function seed(): AppState {
  const createdAt = new Date().toISOString();
  const companies: Company[] = [
    { id: "nexo", name: "Nexo Sistemas", taxId: "B12345678", plan: "ruta", centers: ["Madrid", "Valencia", "Zaragoza", "Sevilla", "Bilbao", "Barcelona"], active: true, createdAt },
    { id: "rutas", name: "Transportes Rutas del Ebro", taxId: "B87654321", plan: "corporativo", centers: ["Zaragoza", "Logroño"], active: true, createdAt },
    { id: "lumen", name: "Estudio Lumen Audiovisual", taxId: "B11223344", plan: "basico", centers: ["Sevilla"], active: true, createdAt },
  ];

  const user = (u: Omit<User, "passwordHash" | "active" | "absence" | "expectedStart" | "weeklyHours"> & Partial<User> & { password: string }): User => {
    const { password, ...rest } = u;
    return { weeklyHours: 40, expectedStart: null, absence: null, active: true, ...rest, passwordHash: hashPassword(password) };
  };

  const users: User[] = [
    user({ id: "admin", companyId: null, role: "admin", name: DEMO_ACCOUNTS.admin.name, email: DEMO_ACCOUNTS.admin.email, password: DEMO_ACCOUNTS.admin.password, jobTitle: "Administración de Conforma", center: null }),
    user({ id: "carmen", companyId: "nexo", role: "empresa", name: DEMO_ACCOUNTS.empresa.name, email: DEMO_ACCOUNTS.empresa.email, password: DEMO_ACCOUNTS.empresa.password, jobTitle: "Responsable de personas", center: "Madrid" }),
    user({ id: "ruben", companyId: "rutas", role: "empresa", name: "Rubén Lasheras", email: "trafico@rutasdelebro.example", password: randomBytes(12).toString("hex"), jobTitle: "Jefe de tráfico", center: "Zaragoza" }),
    user({ id: "ana", companyId: "lumen", role: "empresa", name: "Ana Prieto", email: "produccion@lumen.example", password: randomBytes(12).toString("hex"), jobTitle: "Producción", center: "Sevilla" }),
  ];

  const sheets: Timesheets = new Map();
  const today = todayKey();
  const previous = previousWorkdays(10);

  for (const e of EMPLOYEES) {
    const email = `${e.id}@nexosistemas.example`;
    const isDemoClient = e.id === "laura";
    users.push(
      user({
        id: e.id,
        companyId: "nexo",
        role: "cliente",
        name: e.name,
        email: isDemoClient ? DEMO_ACCOUNTS.cliente.email : email,
        password: isDemoClient ? DEMO_ACCOUNTS.cliente.password : randomBytes(12).toString("hex"),
        jobTitle: e.role,
        center: { madrid: "Madrid", valencia: "Valencia", zaragoza: "Zaragoza", sevilla: "Sevilla", bilbao: "Bilbao", barcelona: "Barcelona" }[e.base as string] ?? null,
        weeklyHours: e.weeklyHours,
        expectedStart: e.expectedStart ?? null,
        absence: e.absence ?? null,
      }),
    );

    const days = new Map<string, Segment[]>();
    days.set(today, e.today.map((s) => ({ ...s })));
    previous.forEach((key, index) => {
      if (e.absence) return;
      const hours = index < 3 ? e.previousDays[index]! : e.weeklyHours / 5 + jitter(`${e.id}${key}`, 3) / 10;
      const trip = index < 3 ? PAST_TRIPS.find((t) => t.employee === e.name && DAY_INDEX[t.day] === index) : undefined;
      days.set(key, pastDay(`${e.id}${key}`, e.base, hours, trip));
    });
    sheets.set(e.id, days);
  }

  // Algunos conductores en la empresa de transporte, para que el administrador vea varias empresas con gente.
  const drivers = [
    ["Íñigo Sanz", "Conductor"],
    ["Marina Gómez", "Conductora"],
    ["Hugo Abad", "Mozo de almacén"],
  ] as const;
  drivers.forEach(([name, jobTitle], i) => {
    const id = `rutas-${i}`;
    users.push(user({ id, companyId: "rutas", role: "cliente", name, email: `${id}@rutasdelebro.example`, password: randomBytes(12).toString("hex"), jobTitle, center: "Zaragoza" }));
    const days = new Map<string, Segment[]>();
    previous.forEach((key) => days.set(key, pastDay(`${id}${key}`, "zaragoza", 8 + jitter(`${id}${key}`, 6) / 10)));
    days.set(today, [{ kind: "work", start: 6 * 60 + 30 + i * 15, end: null, place: "Nave · Zaragoza" }]);
    sheets.set(id, days);
  });

  return { companies, users, sheets, positions: new Map(), sessions: new Map(), loginAttempts: new Map() };
}

const g = globalThis as typeof globalThis & { __conformaApp?: AppState };

export function state(): AppState {
  g.__conformaApp ??= seed();
  return g.__conformaApp;
}

export function resetAppStore() {
  g.__conformaApp = seed();
}

// ---------------------------------------------------------------------------
// Consultas

export function now(): number {
  return demoClock();
}

export function findUser(id: string): User | undefined {
  return state().users.find((u) => u.id === id);
}

export function findUserByEmail(email: string): User | undefined {
  const normalized = email.trim().toLowerCase();
  return state().users.find((u) => u.email.toLowerCase() === normalized);
}

export function findCompany(id: string | null): Company | undefined {
  return id ? state().companies.find((c) => c.id === id) : undefined;
}

export function companyUsers(companyId: string): User[] {
  return state().users.filter((u) => u.companyId === companyId);
}

export function daySegments(userId: string, key = todayKey()): Segment[] {
  return state().sheets.get(userId)?.get(key) ?? [];
}

export function userDays(userId: string): [string, Segment[]][] {
  const days = state().sheets.get(userId);
  if (!days) return [];
  return [...days.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
}

export function seatsUsed(companyId: string): number {
  return state().users.filter((u) => u.companyId === companyId && u.role === "cliente" && u.active).length;
}

// ---------------------------------------------------------------------------
// Sesiones

/** Hasta 5 intentos por correo cada 5 minutos. */
export function allowLoginAttempt(email: string): boolean {
  const key = email.trim().toLowerCase();
  const cutoff = Date.now() - 5 * 60_000;
  const attempts = (state().loginAttempts.get(key) ?? []).filter((t) => t > cutoff);
  if (attempts.length >= 5) {
    state().loginAttempts.set(key, attempts);
    return false;
  }
  attempts.push(Date.now());
  state().loginAttempts.set(key, attempts);
  return true;
}

export function clearLoginAttempts(email: string) {
  state().loginAttempts.delete(email.trim().toLowerCase());
}

export function authenticate(email: string, password: string): User | null {
  const user = findUserByEmail(email);
  // Se calcula el hash aunque el usuario no exista para no revelar qué correos están dados de alta.
  const ok = verifyPassword(password, user?.passwordHash ?? hashPassword("x"));
  if (!user || !ok || !user.active) return null;
  const company = findCompany(user.companyId);
  if (user.role !== "admin" && (!company || !company.active)) return null;
  return user;
}

export function createSession(userId: string): string {
  const token = randomBytes(32).toString("base64url");
  state().sessions.set(token, { userId, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

export function sessionUser(token: string | undefined): User | null {
  if (!token) return null;
  const session = state().sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (session) state().sessions.delete(token);
    return null;
  }
  const user = findUser(session.userId);
  if (!user || !user.active) return null;
  return user;
}

export function destroySession(token: string | undefined) {
  if (token) state().sessions.delete(token);
}

function endSessionsOf(userId: string) {
  for (const [token, session] of state().sessions) if (session.userId === userId) state().sessions.delete(token);
}

// ---------------------------------------------------------------------------
// Fichajes

export const CLOCK_ACTIONS = ["entrada", "pausa", "reanudar", "desplazamiento", "llegada", "salida"] as const;
export type ClockAction = (typeof CLOCK_ACTIONS)[number];

export type ClockState = "off" | "working" | "pause" | "travel" | "done";

export function clockState(segments: readonly Segment[]): ClockState {
  const open = segments.find((s) => s.end === null);
  if (open) return open.kind === "work" ? "working" : open.kind;
  return segments.length ? "done" : "off";
}

export const ALLOWED_ACTIONS: Record<ClockState, readonly ClockAction[]> = {
  off: ["entrada"],
  done: ["entrada"],
  working: ["salida", "pausa", "desplazamiento"],
  pause: ["reanudar"],
  travel: ["llegada"],
};

export interface TripInput {
  from: CityId;
  to: CityId;
  mode: TravelMode;
  km: number;
}

export type Result = { ok: true } | { ok: false; error: string };

/** Lugar que se guarda si el cliente no escribe ninguno: el destino al llegar, si no su centro. */
function defaultPlace(user: User, arrivedAt: Segment | undefined): string {
  if (arrivedAt?.kind === "travel" && arrivedAt.to) return `Cliente · ${CITIES[arrivedAt.to].name}`;
  return user.center ? `Centro · ${user.center}` : "Sin ubicación";
}

/** Las posiciones solo se guardan con la jornada abierta; al salir se descarta la última. */
export function recordPosition(userId: string, position: Position): Result {
  const user = findUser(userId);
  if (!user || user.role !== "cliente") return { ok: false, error: "Solo los clientes envían su posición." };
  const open = clockState(daySegments(userId));
  if (open === "off" || open === "done") return { ok: false, error: "No hay jornada abierta." };
  const last = state().positions.get(userId);
  if (!last || position.at >= last.at) state().positions.set(userId, position);
  return { ok: true };
}

export function lastPosition(userId: string): Position | undefined {
  return state().positions.get(userId);
}

export function clockIn(userId: string, action: ClockAction, placeInput: string | null, trip?: TripInput): Result {
  const user = findUser(userId);
  if (!user || user.role !== "cliente") return { ok: false, error: "Solo los clientes fichan jornada." };
  const sheets = state().sheets;
  if (!sheets.has(userId)) sheets.set(userId, new Map());
  const days = sheets.get(userId)!;
  const key = todayKey();
  if (!days.has(key)) days.set(key, []);
  const segments = days.get(key)!;

  if (!ALLOWED_ACTIONS[clockState(segments)].includes(action)) return { ok: false, error: "Esa acción no está disponible ahora mismo." };
  if (action === "desplazamiento" && !trip) return { ok: false, error: "Indica el origen y el destino del viaje." };

  const at = now();
  const open = segments.find((s) => s.end === null);
  if (open) open.end = Math.max(at, open.start);
  const place = placeInput ?? defaultPlace(user, open);

  switch (action) {
    case "entrada":
    case "reanudar":
    case "llegada":
      segments.push({ kind: "work", start: at, end: null, place });
      break;
    case "pausa":
      segments.push({ kind: "pause", start: at, end: null, place: "Pausa" });
      break;
    case "desplazamiento":
      segments.push({ kind: "travel", start: at, end: null, place: "Desplazamiento", ...trip });
      break;
    case "salida":
      state().positions.delete(userId);
      break;
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Gestión de empresas y usuarios

export interface NewCompany {
  name: string;
  taxId: string;
  plan: PlanId;
  centers: string[];
}

export function createCompany(input: NewCompany): Company {
  const company: Company = { id: randomUUID(), ...input, active: true, createdAt: new Date().toISOString() };
  state().companies.push(company);
  return company;
}

export function updateCompany(id: string, patch: Partial<Pick<Company, "plan" | "active" | "name" | "taxId">>): Result {
  const company = findCompany(id);
  if (!company) return { ok: false, error: "La empresa no existe." };
  if (patch.plan) {
    const seats = PLANS[patch.plan].seats;
    if (seats !== null && seatsUsed(id) > seats) return { ok: false, error: `Ese plan admite ${seats} usuarios y la empresa tiene ${seatsUsed(id)} activos.` };
  }
  Object.assign(company, patch);
  if (patch.active === false) for (const u of companyUsers(id)) endSessionsOf(u.id);
  return { ok: true };
}

export function addCenter(companyId: string, center: string): Result {
  const company = findCompany(companyId);
  if (!company) return { ok: false, error: "La empresa no existe." };
  const name = center.trim();
  if (company.centers.some((c) => c.toLowerCase() === name.toLowerCase())) return { ok: false, error: "Ese centro ya existe." };
  company.centers.push(name);
  return { ok: true };
}

export function removeCenter(companyId: string, center: string): Result {
  const company = findCompany(companyId);
  if (!company) return { ok: false, error: "La empresa no existe." };
  company.centers = company.centers.filter((c) => c !== center);
  for (const u of companyUsers(companyId)) if (u.center === center) u.center = null;
  return { ok: true };
}

export interface NewUser {
  companyId: string;
  role: "empresa" | "cliente";
  name: string;
  email: string;
  password: string;
  jobTitle: string;
  center: string | null;
  weeklyHours: number;
}

export function createUser(input: NewUser): Result {
  const company = findCompany(input.companyId);
  if (!company) return { ok: false, error: "La empresa no existe." };
  if (findUserByEmail(input.email)) return { ok: false, error: "Ya hay un usuario con ese correo." };
  if (input.role === "cliente") {
    const seats = PLANS[company.plan].seats;
    if (seats !== null && seatsUsed(company.id) >= seats) return { ok: false, error: `El plan ${PLANS[company.plan].label} admite ${seats} usuarios y ya están ocupados.` };
  }
  const { password, ...rest } = input;
  state().users.push({
    id: randomUUID(),
    ...rest,
    email: input.email.trim().toLowerCase(),
    center: input.center && company.centers.includes(input.center) ? input.center : null,
    passwordHash: hashPassword(password),
    expectedStart: null,
    absence: null,
    active: true,
  });
  return { ok: true };
}

export function setUserActive(userId: string, active: boolean): Result {
  const user = findUser(userId);
  if (!user || user.role === "admin") return { ok: false, error: "El usuario no existe." };
  if (active && user.role === "cliente" && user.companyId) {
    const company = findCompany(user.companyId)!;
    const seats = PLANS[company.plan].seats;
    if (seats !== null && seatsUsed(company.id) >= seats) return { ok: false, error: "No quedan plazas libres en el plan." };
  }
  user.active = active;
  if (!active) endSessionsOf(userId);
  return { ok: true };
}

export function setPassword(userId: string, password: string): Result {
  const user = findUser(userId);
  if (!user) return { ok: false, error: "El usuario no existe." };
  user.passwordHash = hashPassword(password);
  return { ok: true };
}

export function updateUser(userId: string, patch: Partial<Pick<User, "center" | "jobTitle" | "weeklyHours" | "name">>): Result {
  const user = findUser(userId);
  if (!user) return { ok: false, error: "El usuario no existe." };
  Object.assign(user, patch);
  return { ok: true };
}
