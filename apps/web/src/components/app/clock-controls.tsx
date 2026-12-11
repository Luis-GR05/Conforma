"use client";

import { CarProfileIcon, CoffeeIcon, MapPinIcon, PlayIcon, SignInIcon, SignOutIcon, XIcon, type Icon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { clock as clockAction, type FormState } from "@/app/app/actions";
import { CITIES, MODE_LABELS, type CityId, type TravelMode } from "@/lib/demo/data";

type ClockAction = "entrada" | "pausa" | "reanudar" | "desplazamiento" | "llegada" | "salida";

const ACTIONS: Record<ClockAction, { label: string; icon: Icon }> = {
  entrada: { label: "Fichar entrada", icon: SignInIcon },
  pausa: { label: "Pausa", icon: CoffeeIcon },
  reanudar: { label: "Reanudar jornada", icon: PlayIcon },
  desplazamiento: { label: "Desplazamiento", icon: CarProfileIcon },
  llegada: { label: "He llegado", icon: MapPinIcon },
  salida: { label: "Fichar salida", icon: SignOutIcon },
};

const initial: FormState = { ok: false, message: null };
const ease = [0.22, 1, 0.36, 1] as const;

interface ClockControlsProps {
  allowed: readonly ClockAction[];
  defaultFrom: CityId;
}

/** Botones de fichaje del cliente. El desplazamiento pide origen, destino, medio y kilómetros. */
export function ClockControls({ allowed, defaultFrom }: ClockControlsProps) {
  const [state, formAction] = useActionState(clockAction, initial);
  const [tripOpen, setTripOpen] = useState(false);
  const router = useRouter();

  // La jornada avanza aunque nadie toque nada: se refresca cada minuto.
  useEffect(() => {
    const id = window.setInterval(() => router.refresh(), 60_000);
    return () => window.clearInterval(id);
  }, [router]);

  useEffect(() => {
    if (state.ok) setTripOpen(false);
  }, [state]);

  const [primary, ...secondary] = allowed;

  return (
    <div>
      {primary ? (
        <form action={formAction}>
          <input type="hidden" name="action" value={primary} />
          <ActionButton action={primary} primary />
        </form>
      ) : null}

      {secondary.length ? (
        <div className="mt-2 grid grid-cols-2 gap-2">
          {secondary.map((action) =>
            action === "desplazamiento" ? (
              <button
                key={action}
                type="button"
                onClick={() => setTripOpen(true)}
                className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-surface text-sm font-medium text-ink transition-colors hover:border-border-strong"
              >
                <CarProfileIcon aria-hidden="true" weight="bold" className="size-4" />
                {ACTIONS[action].label}
              </button>
            ) : (
              <form key={action} action={formAction}>
                <input type="hidden" name="action" value={action} />
                <ActionButton action={action} />
              </form>
            ),
          )}
        </div>
      ) : null}

      {!state.ok && state.message ? (
        <p role="alert" className="mt-3 rounded-lg bg-critical-soft px-3 py-2 text-sm text-critical">
          {state.message}
        </p>
      ) : null}

      <AnimatePresence>
        {tripOpen ? (
          <motion.div
            key="trip"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
            onClick={(event) => event.target === event.currentTarget && setTripOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="trip-title"
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              transition={{ duration: 0.3, ease }}
              className="w-full max-w-md rounded-t-3xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-lift sm:rounded-3xl"
            >
              <div className="flex items-center justify-between">
                <h2 id="trip-title" className="font-sans text-lg font-semibold text-ink">
                  Nuevo desplazamiento
                </h2>
                <button type="button" onClick={() => setTripOpen(false)} aria-label="Cerrar" className="grid size-10 place-items-center rounded-full text-muted hover:bg-surface-muted">
                  <XIcon aria-hidden="true" className="size-5" />
                </button>
              </div>
              <form action={formAction} className="mt-4 space-y-3">
                <input type="hidden" name="action" value="desplazamiento" />
                <div className="grid grid-cols-2 gap-3">
                  <CitySelect name="from" label="Desde" defaultValue={defaultFrom} />
                  <CitySelect name="to" label="Hasta" defaultValue={defaultFrom === "valencia" ? "madrid" : "valencia"} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="field">
                    <span className="field-label">Medio</span>
                    <select name="mode" defaultValue="coche" className="input">
                      {(Object.keys(MODE_LABELS) as TravelMode[]).map((mode) => (
                        <option key={mode} value={mode}>
                          {MODE_LABELS[mode]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">Kilómetros</span>
                    <input name="km" type="number" inputMode="numeric" min={1} max={2000} defaultValue={100} required className="input" />
                  </label>
                </div>
                {!state.ok && state.message ? (
                  <p role="alert" className="rounded-lg bg-critical-soft px-3 py-2 text-sm text-critical">
                    {state.message}
                  </p>
                ) : null}
                <SubmitTrip />
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function CitySelect({ name, label, defaultValue }: { name: string; label: string; defaultValue: CityId }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <select name={name} defaultValue={defaultValue} className="input">
        {(Object.keys(CITIES) as CityId[]).map((id) => (
          <option key={id} value={id}>
            {CITIES[id].name}
          </option>
        ))}
      </select>
    </label>
  );
}

function SubmitTrip() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-primary min-h-12 w-full">
      <CarProfileIcon aria-hidden="true" weight="bold" className="size-5" />
      {pending ? "Registrando…" : "Empezar desplazamiento"}
    </button>
  );
}

function ActionButton({ action, primary = false }: { action: ClockAction; primary?: boolean }) {
  const { pending } = useFormStatus();
  const { label, icon: ActionIcon } = ACTIONS[action];
  return (
    <button
      type="submit"
      disabled={pending}
      className={`flex w-full items-center justify-center gap-2 rounded-2xl font-semibold transition-[transform,background-color,border-color] duration-200 active:scale-[0.98] disabled:opacity-70 ${
        primary ? "min-h-16 bg-primary text-lg text-on-primary hover:bg-primary-hover" : "min-h-12 border border-border bg-surface text-sm text-ink hover:border-border-strong"
      }`}
    >
      <ActionIcon aria-hidden="true" weight="bold" className={primary ? "size-6" : "size-4"} />
      {pending ? "Registrando…" : label}
    </button>
  );
}
