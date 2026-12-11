"use client";

import {
  ArrowClockwiseIcon,
  BatteryFullIcon,
  CarProfileIcon,
  CellSignalFullIcon,
  ClockCounterClockwiseIcon,
  CoffeeIcon,
  HouseIcon,
  MapPinIcon,
  PathIcon,
  PlayIcon,
  SignInIcon,
  SignOutIcon,
  UserIcon,
  WifiHighIcon,
  type Icon,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { clock, duration, STATUS_LABELS, type Status } from "@/lib/demo/timesheet";
import type { ClockAction, DemoSnapshot } from "@/lib/server/demo/store";
import { LogoMark } from "../logo";

const ACTIONS: Record<ClockAction, { label: string; icon: Icon }> = {
  entrada: { label: "Fichar entrada", icon: SignInIcon },
  pausa: { label: "Pausa", icon: CoffeeIcon },
  reanudar: { label: "Reanudar jornada", icon: PlayIcon },
  desplazamiento: { label: "Desplazamiento", icon: CarProfileIcon },
  llegada: { label: "He llegado", icon: MapPinIcon },
  salida: { label: "Fichar salida", icon: SignOutIcon },
};

const STATUS_TONE: Record<Status, string> = {
  working: "bg-primary-soft text-primary",
  travel: "bg-accent-soft text-accent",
  pause: "bg-medium-soft text-medium",
  off: "bg-surface-muted text-muted",
  missing: "bg-critical-soft text-critical",
  absent: "bg-surface-muted text-muted",
};

const SEGMENT = {
  work: { label: "Trabajo", icon: SignInIcon, tone: "bg-primary-soft text-primary" },
  travel: { label: "Desplazamiento", icon: CarProfileIcon, tone: "bg-accent-soft text-accent" },
  pause: { label: "Pausa", icon: CoffeeIcon, tone: "bg-medium-soft text-medium" },
} as const;

const TABS: readonly { icon: Icon; label: string }[] = [
  { icon: HouseIcon, label: "Inicio" },
  { icon: ClockCounterClockwiseIcon, label: "Historial" },
  { icon: PathIcon, label: "Viajes" },
  { icon: UserIcon, label: "Perfil" },
];

interface PhoneClockProps {
  /** Se llama tras cada fichaje correcto, por ejemplo para refrescar el panel. */
  onChange?: () => void;
  /** Ancho del dispositivo; el alto sale de la proporción de un móvil real (19,5:9). */
  className?: string;
}

/**
 * La app de fichaje tal como se ve instalada en un móvil: marco con botones laterales, isla,
 * barra de estado, pestañas inferiores e indicador de inicio. Ficha de verdad contra el servidor de la demo.
 */
export function PhoneClock({ onChange, className = "w-[340px]" }: PhoneClockProps) {
  const [data, setData] = useState<DemoSnapshot | null>(null);
  const [busy, setBusy] = useState<ClockAction | "reiniciar" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const response = await fetch("/api/demo/fichaje", { cache: "no-store" });
    if (response.ok) setData((await response.json()) as DemoSnapshot);
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(id);
  }, [load]);

  async function send(action: ClockAction | "reiniciar") {
    setBusy(action);
    setError(null);
    try {
      const response = await fetch("/api/demo/fichaje", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        setError((body as { error?: string }).error ?? "No se ha podido fichar.");
      } else {
        setData(body as DemoSnapshot);
        onChange?.();
      }
    } catch {
      setError("Sin conexión con el servidor.");
    }
    setBusy(null);
  }

  const you = data?.you;
  const [primary, ...secondary] = data?.allowed ?? [];
  const worked = you ? you.workedToday + you.travelToday : 0;
  const onShift = you !== undefined && you.status !== "off" && you.status !== "missing";

  return (
    <div className={`relative mx-auto aspect-[9/19.5] max-w-full ${className}`}>
      {/* Botones laterales del dispositivo. */}
      <span aria-hidden="true" className="absolute -left-[3px] top-[18%] h-[4%] w-[3px] rounded-l bg-[#2a2a2d]" />
      <span aria-hidden="true" className="absolute -left-[3px] top-[25%] h-[8%] w-[3px] rounded-l bg-[#2a2a2d]" />
      <span aria-hidden="true" className="absolute -left-[3px] top-[35%] h-[8%] w-[3px] rounded-l bg-[#2a2a2d]" />
      <span aria-hidden="true" className="absolute -right-[3px] top-[28%] h-[12%] w-[3px] rounded-r bg-[#2a2a2d]" />

      <div className="h-full rounded-[58px] bg-gradient-to-br from-[#6b6b70] via-[#2a2a2e] to-[#5a5a5f] p-[3px] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.55),0_0_0_1px_rgb(255_255_255/0.1)]">
        <div className="h-full rounded-[55px] bg-black p-[10px]">
          <div className="theme-paper relative flex h-full flex-col overflow-hidden rounded-[45px] bg-bg text-ink">
            {/* Barra de estado e isla. */}
            <div className="relative flex h-12 shrink-0 items-center justify-between px-7 pt-1 text-[0.8rem] font-semibold">
              <span>{data ? clock(data.now) : "12:40"}</span>
              <span aria-hidden="true" className="absolute left-1/2 top-2.5 h-[32px] w-[32%] -translate-x-1/2 rounded-full bg-black" />
              <span aria-hidden="true" className="flex items-center gap-1">
                <CellSignalFullIcon weight="fill" className="size-4" />
                <WifiHighIcon weight="bold" className="size-4" />
                <BatteryFullIcon weight="fill" className="size-5" />
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 [scrollbar-width:none]">
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2.5">
                  <LogoMark className="size-8" />
                  <div className="leading-tight">
                    <p className="text-[0.7rem] text-muted">Nexo Sistemas</p>
                    <p className="text-[0.95rem] font-semibold">Hola, Alex</p>
                  </div>
                </div>
                {you ? (
                  <span className={`rounded-full px-2.5 py-1 text-[0.68rem] font-medium ${STATUS_TONE[you.status]}`}>{STATUS_LABELS[you.status]}</span>
                ) : null}
              </div>

              <div className="mt-5 rounded-[22px] bg-surface p-5 text-center shadow-[0_1px_2px_rgb(0_0_0/0.05),0_0_0_1px_var(--border)]">
                <p className="text-[0.7rem] uppercase tracking-[0.08em] text-muted">Jornada de hoy</p>
                <p className="mt-1 font-display text-[2.9rem] leading-none" aria-live="polite">
                  {duration(worked)}
                </p>
                <p className="mt-3 flex items-center justify-center gap-1 text-[0.72rem] text-muted">
                  <MapPinIcon aria-hidden="true" weight="fill" className="size-3.5 text-primary" />
                  {onShift ? you.place : "La ubicación se guarda solo al fichar"}
                </p>
              </div>

              <div className="mt-4 space-y-2">
                {primary ? (
                  <ActionButton action={primary} primary busy={busy === primary} onClick={() => void send(primary)} />
                ) : (
                  <p className="py-3 text-center text-sm text-muted">Jornada cerrada. ¡Hasta mañana!</p>
                )}
                {secondary.length ? (
                  <div className="grid grid-cols-2 gap-2">
                    {secondary.map((action) => (
                      <ActionButton key={action} action={action} busy={busy === action} onClick={() => void send(action)} />
                    ))}
                  </div>
                ) : null}
              </div>

              <p role="alert" className="mt-1 min-h-4 text-center text-[0.7rem] text-critical">
                {error}
              </p>

              <p className="mt-1 text-[0.7rem] font-medium uppercase tracking-[0.08em] text-muted">Hoy</p>
              <ol className="mt-2 space-y-1.5" aria-label="Fichajes de hoy">
                <AnimatePresence initial={false}>
                  {(you?.segments ?? [])
                    .slice()
                    .reverse()
                    .map((segment) => {
                      const meta = SEGMENT[segment.kind];
                      const SegmentIcon = meta.icon;
                      return (
                        <motion.li
                          key={`${segment.kind}-${segment.start}`}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <div className="flex items-center gap-3 rounded-2xl bg-surface px-3 py-2.5 shadow-[0_0_0_1px_var(--border)]">
                            <span className={`grid size-8 place-items-center rounded-xl ${meta.tone}`}>
                              <SegmentIcon aria-hidden="true" weight="bold" className="size-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[0.8rem] font-medium">{meta.label}</span>
                              <span className="block truncate text-[0.68rem] text-muted">{segment.place}</span>
                            </span>
                            <span className="font-mono text-[0.68rem] text-muted">
                              {clock(segment.start)}–{segment.end === null ? "ahora" : clock(segment.end)}
                            </span>
                          </div>
                        </motion.li>
                      );
                    })}
                </AnimatePresence>
                {you && you.segments.length === 0 ? (
                  <li className="rounded-2xl border border-dashed border-border px-3 py-4 text-center text-[0.72rem] text-muted">
                    Aún no has fichado hoy
                  </li>
                ) : null}
              </ol>

              {you?.segments.length ? (
                <button
                  type="button"
                  onClick={() => void send("reiniciar")}
                  className="mx-auto mt-3 flex items-center gap-1 text-[0.68rem] text-muted hover:text-ink"
                >
                  <ArrowClockwiseIcon aria-hidden="true" className="size-3" />
                  Reiniciar la demo
                </button>
              ) : null}
            </div>

            {/* Pestañas de la app instalada e indicador de inicio. */}
            <nav aria-label="Secciones de la app" className="shrink-0 border-t border-border bg-surface px-3 pb-2 pt-2">
              <ul className="grid grid-cols-4">
                {TABS.map(({ icon: TabIcon, label }, index) => (
                  <li key={label} className={`flex flex-col items-center gap-0.5 text-[0.62rem] ${index === 0 ? "text-primary" : "text-muted"}`}>
                    <TabIcon aria-hidden="true" weight={index === 0 ? "fill" : "regular"} className="size-[22px]" />
                    {label}
                  </li>
                ))}
              </ul>
              <span aria-hidden="true" className="mx-auto mt-2.5 block h-[5px] w-[36%] rounded-full bg-ink" />
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionButton({ action, primary = false, busy, onClick }: { action: ClockAction; primary?: boolean; busy: boolean; onClick: () => void }) {
  const { label, icon: ActionIcon } = ACTIONS[action];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={`flex w-full items-center justify-center gap-2 rounded-2xl font-semibold transition-[transform,background-color] duration-200 active:scale-[0.97] disabled:opacity-70 ${
        primary
          ? "min-h-14 bg-primary text-[0.95rem] text-on-primary hover:bg-primary-hover"
          : "min-h-11 bg-surface text-[0.75rem] text-ink shadow-[0_0_0_1px_var(--border)] hover:shadow-[0_0_0_1px_var(--border-strong)]"
      }`}
    >
      <ActionIcon aria-hidden="true" weight="bold" className={primary ? "size-5" : "size-4"} />
      {label}
    </button>
  );
}
