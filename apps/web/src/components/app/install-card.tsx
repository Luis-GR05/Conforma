"use client";

import { CheckCircleIcon, DeviceMobileIcon, DownloadSimpleIcon } from "@phosphor-icons/react";
import { useInstall } from "./install";

const STEPS = {
  ios: "En Safari, toca Compartir y luego «Añadir a pantalla de inicio».",
  android: "En Chrome, abre el menú ⋮ y toca «Instalar aplicación».",
  desktop: "En Chrome o Edge, pulsa el icono de instalar de la barra de direcciones.",
} as const;

/** Tarjeta para instalar la app en el dispositivo actual. */
export function InstallCard() {
  const { canPrompt, installed, platform, install } = useInstall();
  return (
    <section className="card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
          {installed ? <CheckCircleIcon aria-hidden="true" weight="fill" className="size-5" /> : <DeviceMobileIcon aria-hidden="true" weight="duotone" className="size-5" />}
        </span>
        <div className="min-w-0">
          <h2 className="font-sans text-[0.95rem] font-semibold text-ink">{installed ? "App instalada" : "Instala la app"}</h2>
          <p className="mt-1 text-sm text-muted">
            {installed ? "Ya abres Conforma desde tu pantalla de inicio." : platform ? STEPS[platform] : "Tenla a un toque desde la pantalla de inicio."}
          </p>
          {canPrompt && !installed ? (
            <button type="button" onClick={() => void install()} className="btn btn-primary btn-sm mt-3">
              <DownloadSimpleIcon aria-hidden="true" weight="bold" className="size-4" />
              Instalar ahora
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
