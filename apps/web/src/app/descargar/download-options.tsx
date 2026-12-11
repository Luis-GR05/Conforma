"use client";

import { AndroidLogoIcon, AppleLogoIcon, CheckCircleIcon, DownloadSimpleIcon, MonitorIcon, type Icon } from "@phosphor-icons/react";
import Link from "next/link";
import { RegisterServiceWorker, useInstall, type Platform } from "@/components/app/install";

const OPTIONS: readonly { id: Platform; title: string; icon: Icon; steps: readonly string[] }[] = [
  {
    id: "android",
    title: "Android",
    icon: AndroidLogoIcon,
    steps: ["Abre esta página en Chrome.", "Pulsa «Descargar ahora» o el menú ⋮ › «Instalar aplicación».", "Abre Conforma desde la pantalla de inicio y entra con tu correo."],
  },
  {
    id: "ios",
    title: "iPhone y iPad",
    icon: AppleLogoIcon,
    steps: ["Abre esta página en Safari.", "Toca Compartir y luego «Añadir a pantalla de inicio».", "Abre Conforma desde la pantalla de inicio y entra con tu correo."],
  },
  {
    id: "desktop",
    title: "Windows y Mac",
    icon: MonitorIcon,
    steps: ["Abre esta página en Chrome o Edge.", "Pulsa «Descargar ahora» o el icono de instalar de la barra de direcciones.", "Conforma queda en el menú de inicio o en el Dock como cualquier programa."],
  },
];

export function DownloadOptions() {
  const { canPrompt, installed, platform, install } = useInstall();

  return (
    <>
      <RegisterServiceWorker />
      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
        {installed ? (
          <Link href="/app" className="btn btn-primary min-h-12 px-6">
            <CheckCircleIcon aria-hidden="true" weight="fill" className="size-5" />
            Ya está instalada: abrir la app
          </Link>
        ) : (
          <button type="button" onClick={() => void install()} disabled={!canPrompt} className="btn btn-primary min-h-12 px-6 disabled:cursor-default disabled:opacity-60">
            <DownloadSimpleIcon aria-hidden="true" weight="bold" className="size-5" />
            Descargar ahora
          </button>
        )}
        <Link href="/entrar" className="btn btn-secondary min-h-12 px-6">
          Usarla en el navegador
        </Link>
      </div>
      {!installed && !canPrompt ? (
        <p className="mt-3 text-sm text-muted">Si el botón no se activa, sigue los pasos de tu dispositivo.</p>
      ) : null}

      <ol className="mt-14 grid gap-4 md:grid-cols-3">
        {OPTIONS.map(({ id, title, icon: OptionIcon, steps }) => (
          <li key={id} className={`card p-6 ${platform === id ? "ring-2 ring-primary/40" : ""}`}>
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-surface-muted text-ink">
                <OptionIcon aria-hidden="true" weight="fill" className="size-6" />
              </span>
              <h2 className="font-sans text-lg font-semibold text-ink">{title}</h2>
              {platform === id ? <span className="ml-auto text-xs font-medium text-primary">Tu dispositivo</span> : null}
            </div>
            <ol className="mt-5 space-y-3">
              {steps.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm text-muted">
                  <span className="font-mono text-xs leading-5 text-ink">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </>
  );
}
