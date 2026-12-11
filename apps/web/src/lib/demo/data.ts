/**
 * Datos de ejemplo del panel de control horario: una empresa de informática ficticia
 * con técnicos que se desplazan entre ciudades. Las horas son minutos desde medianoche.
 */

export const DEMO_COMPANY = "Nexo Sistemas";

/** Hora fija del panel de demostración, para que siempre muestre una jornada a medias. */
export const DEMO_NOW = 12 * 60 + 40;

export type SegmentKind = "work" | "travel" | "pause";
export type TravelMode = "coche" | "tren" | "avion" | "furgoneta";

export interface Segment {
  kind: SegmentKind;
  start: number;
  /** null: sigue abierto a la hora actual. */
  end: number | null;
  place: string;
  /** Solo en desplazamientos. */
  from?: CityId;
  to?: CityId;
  mode?: TravelMode;
  km?: number;
}

export type CityId =
  | "madrid"
  | "valencia"
  | "barcelona"
  | "zaragoza"
  | "huesca"
  | "toledo"
  | "sevilla"
  | "cordoba"
  | "bilbao"
  | "alicante";

export const CITIES: Record<CityId, { name: string; lon: number; lat: number }> = {
  madrid: { name: "Madrid", lon: -3.7, lat: 40.42 },
  valencia: { name: "Valencia", lon: -0.38, lat: 39.47 },
  barcelona: { name: "Barcelona", lon: 2.17, lat: 41.39 },
  zaragoza: { name: "Zaragoza", lon: -0.89, lat: 41.65 },
  huesca: { name: "Huesca", lon: -0.41, lat: 42.14 },
  toledo: { name: "Toledo", lon: -4.03, lat: 39.86 },
  sevilla: { name: "Sevilla", lon: -5.98, lat: 37.39 },
  cordoba: { name: "Córdoba", lon: -4.78, lat: 37.89 },
  bilbao: { name: "Bilbao", lon: -2.93, lat: 43.26 },
  alicante: { name: "Alicante", lon: -0.49, lat: 38.35 },
};

export interface Employee {
  id: string;
  name: string;
  role: string;
  base: CityId;
  /** Jornada semanal pactada, en horas. */
  weeklyHours: number;
  /** Horas trabajadas de lunes a miércoles. */
  previousDays: [number, number, number];
  today: Segment[];
  absence?: "vacaciones" | "baja";
  /** Hora de entrada prevista, para detectar fichajes olvidados. */
  expectedStart?: number;
}

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

export const EMPLOYEES: readonly Employee[] = [
  {
    id: "laura",
    name: "Laura Méndez",
    role: "Técnica de sistemas",
    base: "madrid",
    weeklyHours: 40,
    previousDays: [8.2, 8, 9.1],
    today: [
      { kind: "travel", start: h(7, 5), end: h(8, 45), place: "AVE Madrid–Valencia", from: "madrid", to: "valencia", mode: "tren", km: 356 },
      { kind: "work", start: h(8, 50), end: h(11, 30), place: "Grupo Lumen · Valencia" },
      { kind: "pause", start: h(11, 30), end: h(11, 50), place: "Pausa" },
      { kind: "work", start: h(11, 50), end: null, place: "Grupo Lumen · Valencia" },
    ],
  },
  {
    id: "javier",
    name: "Javier Ortega",
    role: "Instalador de redes",
    base: "zaragoza",
    weeklyHours: 40,
    previousDays: [8, 10.3, 8.4],
    today: [
      { kind: "travel", start: h(7, 30), end: h(8, 40), place: "A-23 Zaragoza–Huesca", from: "zaragoza", to: "huesca", mode: "furgoneta", km: 74 },
      { kind: "work", start: h(8, 40), end: null, place: "Clínica Altoaragón · Huesca" },
    ],
  },
  {
    id: "marta",
    name: "Marta Ruiz",
    role: "Consultora",
    base: "madrid",
    weeklyHours: 40,
    previousDays: [8, 7.8, 8.1],
    today: [
      { kind: "work", start: h(8, 0), end: h(11, 40), place: "Oficina · Madrid" },
      { kind: "travel", start: h(11, 40), end: null, place: "A-42 Madrid–Toledo", from: "madrid", to: "toledo", mode: "coche", km: 72 },
    ],
  },
  {
    id: "daniel",
    name: "Daniel Sáez",
    role: "Técnico de campo",
    base: "sevilla",
    weeklyHours: 40,
    previousDays: [8.5, 8, 8.2],
    today: [
      { kind: "work", start: h(7, 45), end: h(10, 10), place: "Ayuntamiento · Sevilla" },
      { kind: "travel", start: h(10, 10), end: h(11, 35), place: "A-4 Sevilla–Córdoba", from: "sevilla", to: "cordoba", mode: "coche", km: 141 },
      { kind: "work", start: h(11, 35), end: h(12, 30), place: "Bodegas Guadalquivir · Córdoba" },
      { kind: "pause", start: h(12, 30), end: null, place: "Pausa para comer" },
    ],
  },
  {
    id: "lucia",
    name: "Lucía Navarro",
    role: "Desarrolladora",
    base: "bilbao",
    weeklyHours: 37.5,
    previousDays: [7.5, 7.6, 7.4],
    today: [{ kind: "work", start: h(9, 0), end: null, place: "Teletrabajo · Bilbao" }],
  },
  {
    id: "pablo",
    name: "Pablo Gil",
    role: "Comercial",
    base: "valencia",
    weeklyHours: 40,
    previousDays: [8.3, 8.8, 8],
    today: [
      { kind: "work", start: h(8, 30), end: h(12, 5), place: "Oficina · Valencia" },
      { kind: "travel", start: h(12, 5), end: null, place: "Tren Valencia–Alicante", from: "valencia", to: "alicante", mode: "tren", km: 166 },
    ],
  },
  {
    id: "elena",
    name: "Elena Castro",
    role: "Soporte técnico",
    base: "madrid",
    weeklyHours: 40,
    previousDays: [8, 8, 8],
    expectedStart: h(9, 0),
    today: [],
  },
  {
    id: "sergio",
    name: "Sergio Molina",
    role: "Técnico de sistemas",
    base: "barcelona",
    weeklyHours: 40,
    previousDays: [0, 0, 0],
    absence: "vacaciones",
    today: [],
  },
];

/** Desplazamientos ya cerrados de días anteriores de esta semana. */
export const PAST_TRIPS = [
  { employee: "Laura Méndez", day: "Miércoles", from: "valencia" as CityId, to: "madrid" as CityId, mode: "tren" as TravelMode, km: 356, minutes: 100 },
  { employee: "Javier Ortega", day: "Martes", from: "zaragoza" as CityId, to: "barcelona" as CityId, mode: "furgoneta" as TravelMode, km: 306, minutes: 190 },
  { employee: "Daniel Sáez", day: "Martes", from: "cordoba" as CityId, to: "sevilla" as CityId, mode: "coche" as TravelMode, km: 141, minutes: 85 },
  { employee: "Marta Ruiz", day: "Lunes", from: "madrid" as CityId, to: "bilbao" as CityId, mode: "avion" as TravelMode, km: 395, minutes: 70 },
];

export const MODE_LABELS: Record<TravelMode, string> = {
  coche: "Coche",
  tren: "Tren",
  avion: "Avión",
  furgoneta: "Furgoneta",
};
