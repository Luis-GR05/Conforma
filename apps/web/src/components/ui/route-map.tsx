"use client";

import { motion, useReducedMotion } from "motion/react";
import { CITIES, type CityId } from "@/lib/demo/data";

export interface MapRoute {
  id: string;
  from: CityId;
  to: CityId;
  /** 0–1 si el trayecto sigue en curso: se dibuja un punto en movimiento. */
  progress?: number | null;
  label?: string;
}

interface RouteMapProps {
  routes: readonly MapRoute[];
  className?: string;
  /** Ciudades con alguien trabajando ahora: se marcan con un pulso. */
  active?: readonly CityId[];
}

const W = 640;
const H = 470;
const LON = [-9.4, 3.4] as const;
const LAT = [36, 43.9] as const;

function project(id: CityId): [number, number] {
  const { lon, lat } = CITIES[id];
  return [((lon - LON[0]) / (LON[1] - LON[0])) * W, ((LAT[1] - lat) / (LAT[1] - LAT[0])) * H];
}

/** Curva suave entre dos ciudades, combada hacia un lado. */
function curve(from: CityId, to: CityId) {
  const [x1, y1] = project(from);
  const [x2, y2] = project(to);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const bend = 0.22;
  const cx = mx - dy * bend;
  const cy = my + dx * bend;
  return { d: `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`, x1, y1, x2, y2, cx, cy };
}

function pointAt(c: ReturnType<typeof curve>, t: number): [number, number] {
  const u = 1 - t;
  return [u * u * c.x1 + 2 * u * t * c.cx + t * t * c.x2, u * u * c.y1 + 2 * u * t * c.cy + t * t * c.y2];
}

/** Mapa abstracto de rutas entre ciudades, sin contorno geográfico: puntos, curvas y movimiento. */
export function RouteMap({ routes, className, active = [] }: RouteMapProps) {
  const reduce = useReducedMotion();
  const cities = new Set<CityId>([...routes.flatMap((r) => [r.from, r.to]), ...active]);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Mapa de desplazamientos del equipo">
      {routes.map((route, index) => {
        const c = curve(route.from, route.to);
        const moving = typeof route.progress === "number";
        const [px, py] = moving ? pointAt(c, Math.min(Math.max(route.progress!, 0), 1)) : [c.x2, c.y2];
        return (
          <g key={route.id}>
            <path d={c.d} fill="none" stroke="var(--border-strong)" strokeOpacity={0.5} strokeWidth={1.5} className="route-dash" />
            <motion.path
              d={c.d}
              fill="none"
              stroke={moving ? "var(--accent)" : "var(--primary)"}
              strokeWidth={2}
              strokeLinecap="round"
              initial={{ pathLength: reduce ? (moving ? route.progress! : 1) : 0 }}
              whileInView={{ pathLength: moving ? route.progress! : 1 }}
              viewport={{ once: true }}
              transition={{ duration: reduce ? 0 : 1.6, delay: 0.3 + index * 0.25, ease: [0.22, 1, 0.36, 1] }}
            />
            {moving ? (
              <motion.g
                initial={{ opacity: reduce ? 1 : 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: reduce ? 0 : 1.6 + index * 0.25 }}
              >
                <circle cx={px} cy={py} r={11} fill="var(--accent)" opacity={0.15} />
                <circle cx={px} cy={py} r={5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
              </motion.g>
            ) : null}
          </g>
        );
      })}

      {[...cities].map((id) => {
        const [x, y] = project(id);
        const pulsing = active.includes(id);
        return (
          <g key={id}>
            {pulsing && !reduce ? (
              <circle cx={x} cy={y} r={6} fill="var(--check)" opacity={0.35}>
                <animate attributeName="r" values="6;16;6" dur="2.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.35;0;0.35" dur="2.4s" repeatCount="indefinite" />
              </circle>
            ) : null}
            <circle cx={x} cy={y} r={4.5} fill="var(--surface)" stroke={pulsing ? "var(--primary)" : "var(--ink)"} strokeWidth={2} />
            <text x={x + 9} y={y + 4} fontSize={12} fill="var(--muted)" style={{ fontFamily: "var(--font-sans)" }}>
              {CITIES[id].name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
