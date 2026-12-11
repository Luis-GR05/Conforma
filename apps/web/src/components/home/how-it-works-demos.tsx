"use client";

import { CheckIcon, DownloadSimpleIcon, FileXlsIcon, FingerprintIcon } from "@phosphor-icons/react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

/** Contador que avanza cada `ms` mientras el bloque está en pantalla. */
function useTicker(steps: number, ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.5 });
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduce) {
      setTick(steps - 1);
      return;
    }
    if (!inView) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % steps), ms);
    return () => window.clearInterval(id);
  }, [inView, reduce, steps, ms]);

  return { ref, tick };
}

/** Paso 1: un toque y queda fichado, con hora y lugar. */
export function TapDemo() {
  const { ref, tick } = useTicker(4, 1100);
  const done = tick >= 2;
  return (
    <div ref={ref} aria-hidden="true" className="flex flex-col items-center gap-4">
      <motion.span
        animate={{ scale: tick === 1 ? 0.9 : 1 }}
        transition={{ duration: 0.3, ease }}
        className={`relative grid size-20 place-items-center rounded-full transition-colors duration-500 ${done ? "bg-primary text-on-primary" : "bg-surface text-ink shadow-card"}`}
      >
        {done ? <CheckIcon weight="bold" className="size-8" /> : <FingerprintIcon weight="duotone" className="size-9" />}
        {tick === 1 ? <span className="absolute inset-0 animate-ping rounded-full bg-primary/30" /> : null}
      </motion.span>
      <motion.div
        animate={{ opacity: done ? 1 : 0, y: done ? 0 : 6 }}
        transition={{ duration: 0.4, ease }}
        className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-ink shadow-card"
      >
        Entrada 08:02 · Grupo Lumen, Valencia
      </motion.div>
    </div>
  );
}

/** Paso 2: el desplazamiento suma kilómetros y tiempo de jornada. */
export function TripDemo() {
  const { ref, tick } = useTicker(30, 120);
  const t = Math.min(tick / 24, 1);
  return (
    <div ref={ref} aria-hidden="true" className="w-full rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-ink">Zaragoza</span>
        <span className="font-medium text-ink">Huesca</span>
      </div>
      <div className="relative mt-3 h-1.5 rounded-full bg-surface-muted">
        <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${t * 100}%` }} />
        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow" style={{ left: `${t * 100}%` }} />
      </div>
      <div className="mt-3 flex justify-between font-mono text-xs text-muted">
        <span>{Math.round(t * 74)} km</span>
        <span>{Math.round(t * 70)} min de jornada</span>
      </div>
    </div>
  );
}

/** Paso 3: el registro mensual se exporta en un clic. */
export function ExportDemo() {
  const { ref, tick } = useTicker(4, 1200);
  return (
    <div ref={ref} aria-hidden="true" className="w-full space-y-2">
      {["Registro de jornada · noviembre", "Desplazamientos · noviembre"].map((name, index) => {
        const ready = tick > index;
        return (
          <div key={name} className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-card">
            <span className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary">
              <FileXlsIcon weight="duotone" className="size-5" />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-ink">{name}</span>
            <motion.span
              animate={{ backgroundColor: ready ? "var(--primary)" : "var(--surface-muted)", color: ready ? "var(--on-primary)" : "var(--muted)" }}
              transition={{ duration: 0.4, ease }}
              className="grid size-8 place-items-center rounded-full"
            >
              {ready ? <CheckIcon weight="bold" className="size-4" /> : <DownloadSimpleIcon weight="bold" className="size-4" />}
            </motion.span>
          </div>
        );
      })}
    </div>
  );
}
