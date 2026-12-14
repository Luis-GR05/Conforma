"use client";

import { AndroidLogoIcon, AppleLogoIcon, DeviceMobileIcon, DownloadSimpleIcon, LinuxLogoIcon, WindowsLogoIcon, type Icon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { RegisterServiceWorker } from "@/components/app/install";
import { site } from "@/lib/site";

type Target = "android" | "ios" | "windows" | "mac";

interface Option {
  id: Target;
  title: string;
  icon: Icon;
  /** Archivo del instalador; sin él se instala desde el navegador. */
  file?: string;
  size?: string;
  steps: readonly string[];
}

const OPTIONS: readonly Option[] = [
  {
    id: "android",
    title: "Android",
    icon: AndroidLogoIcon,
    file: "Conforma-Android.apk",
    size: "APK · Android 8 o posterior",
    steps: [
      "Descarga el archivo y ábrelo desde las notificaciones o la carpeta Descargas.",
      "Si Android lo pide, permite instalar apps de esta fuente.",
      "Entra con tu correo y acepta la ubicación y los avisos: así la jornada sigue aunque cierres la app.",
    ],
  },
  {
    id: "windows",
    title: "Windows",
    icon: WindowsLogoIcon,
    file: "Conforma-Windows.exe",
    size: "Instalador · Windows 10 y 11",
    steps: [
      "Descarga el instalador y ábrelo. Se instala solo, sin pedir permisos de administrador.",
      "Si aparece SmartScreen, pulsa «Más información» y luego «Ejecutar de todas formas».",
      "Al cerrar la ventana, Conforma queda junto al reloj con la jornada en marcha.",
    ],
  },
  {
    id: "mac",
    title: "Mac",
    icon: AppleLogoIcon,
    file: "Conforma-Mac.dmg",
    size: "DMG · Apple silicon e Intel",
    steps: [
      "Abre el archivo y arrastra Conforma a Aplicaciones.",
      "La primera vez, haz clic derecho sobre Conforma y elige «Abrir».",
      "Al cerrar la ventana, Conforma queda en la barra de menús con la jornada en marcha.",
    ],
  },
  {
    id: "ios",
    title: "iPhone y iPad",
    icon: DeviceMobileIcon,
    steps: ["Abre esta página en Safari.", "Toca Compartir y luego «Añadir a pantalla de inicio».", "Abre Conforma desde la pantalla de inicio y entra con tu correo."],
  },
];

function detectTarget(): Target {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Mac/i.test(ua)) return "mac";
  return "windows";
}

const href = (file: string) => `${site.downloads}/${file}`;

export function DownloadOptions() {
  const [target, setTarget] = useState<Target | null>(null);
  useEffect(() => setTarget(detectTarget()), []);

  const mine = OPTIONS.find((option) => option.id === target);

  return (
    <>
      <RegisterServiceWorker />
      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
        {mine?.file ? (
          <a href={href(mine.file)} className="btn btn-primary min-h-12 px-6" download>
            <DownloadSimpleIcon aria-hidden="true" weight="bold" className="size-5" />
            Descargar para {mine.title}
          </a>
        ) : (
          <a href="#plataformas" className="btn btn-primary min-h-12 px-6">
            <DownloadSimpleIcon aria-hidden="true" weight="bold" className="size-5" />
            {mine?.id === "ios" ? "Cómo instalarla en iPhone" : "Elegir dispositivo"}
          </a>
        )}
        <Link href="/entrar" className="btn btn-secondary min-h-12 px-6">
          Usarla en el navegador
        </Link>
      </div>
      {mine?.size ? <p className="mt-3 font-mono text-xs text-muted">{mine.size}</p> : null}

      <ol id="plataformas" className="mt-14 grid scroll-mt-24 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {OPTIONS.map(({ id, title, icon: OptionIcon, file, size, steps }) => (
          <li key={id} className={`card flex flex-col p-6 ${target === id ? "ring-2 ring-primary/40" : ""}`}>
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-surface-muted text-ink">
                <OptionIcon aria-hidden="true" weight="fill" className="size-6" />
              </span>
              <h2 className="font-sans text-lg font-semibold text-ink">{title}</h2>
              {target === id ? <span className="ml-auto text-xs font-medium text-primary">Tu dispositivo</span> : null}
            </div>
            <ol className="mt-5 flex-1 space-y-3">
              {steps.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm text-muted">
                  <span className="font-mono text-xs leading-5 text-ink">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            {file ? (
              <a href={href(file)} download className="btn btn-secondary mt-6 min-h-11 w-full">
                <DownloadSimpleIcon aria-hidden="true" weight="bold" className="size-4" />
                Descargar
                <span className="sr-only"> para {title}</span>
              </a>
            ) : null}
            {size ? <p className="mt-2 text-center font-mono text-[0.7rem] text-muted">{size}</p> : null}
          </li>
        ))}
      </ol>

      <p className="mt-6 flex items-center gap-2 text-sm text-muted">
        <LinuxLogoIcon aria-hidden="true" weight="fill" className="size-4 text-ink" />
        ¿Usas Linux?
        <a href={href("Conforma-Linux.AppImage")} download className="font-medium text-ink underline underline-offset-4">
          Descarga la AppImage
        </a>
      </p>
    </>
  );
}
