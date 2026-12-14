"use client";

import { MapPinIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

export type JourneyState = "off" | "working" | "pause" | "travel";

interface Location {
  latitude: number;
  longitude: number;
  accuracy: number;
  time: number | null;
}

interface WatcherError {
  code?: string;
  message?: string;
}

interface BackgroundGeolocationPlugin {
  addWatcher(
    options: { backgroundTitle: string; backgroundMessage: string; requestPermissions: boolean; stale: boolean; distanceFilter: number },
    callback: (location?: Location, error?: WatcherError) => void,
  ): Promise<string>;
  removeWatcher(options: { id: string }): Promise<void>;
  openSettings(): Promise<void>;
}

interface LocalNotificationsPlugin {
  checkPermissions(): Promise<{ display: string }>;
  requestPermissions(): Promise<{ display: string }>;
}

interface Native {
  geo: BackgroundGeolocationPlugin;
  notifications: LocalNotificationsPlugin;
}

declare global {
  interface Window {
    /** Lo expone la app de escritorio para enseñar el estado de la jornada en la bandeja. */
    conformaEscritorio?: { jornada(state: JourneyState): void };
  }
}

const SEND_EVERY_MS = 60_000;
const TITLES: Record<Exclude<JourneyState, "off">, string> = {
  working: "Jornada en curso",
  travel: "Desplazamiento en curso",
  pause: "Jornada en pausa",
};

let native: Promise<Native | null> | null = null;
let watcherId: string | null = null;
let watcherState: JourneyState = "off";
let queue: { lat: number; lng: number; accuracy: number; at: number }[] = [];
let timer: number | null = null;
let lastSent = 0;

/** Plugins nativos solo dentro de la app instalada; en el navegador no hace nada. */
function loadNative(): Promise<Native | null> {
  native ??= import("@capacitor/core").then(({ Capacitor, registerPlugin }) =>
    Capacitor.isNativePlatform()
      ? {
          geo: registerPlugin<BackgroundGeolocationPlugin>("BackgroundGeolocation"),
          notifications: registerPlugin<LocalNotificationsPlugin>("LocalNotifications"),
        }
      : null,
  );
  return native;
}

async function flush() {
  timer = null;
  if (!queue.length) return;
  const batch = queue;
  queue = [];
  lastSent = Date.now();
  try {
    const response = await fetch("/api/app/posicion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(batch),
      credentials: "same-origin",
      keepalive: true,
    });
    // Sin red se reintenta con el siguiente lote; con la jornada cerrada o sin sesión se descarta.
    if (response.status >= 500) queue = [...batch, ...queue].slice(-200);
  } catch {
    queue = [...batch, ...queue].slice(-200);
  }
}

function enqueue(location: Location) {
  queue.push({ lat: location.latitude, lng: location.longitude, accuracy: Math.round(location.accuracy), at: location.time ?? Date.now() });
  // Como mucho un envío por minuto: el primero sale enseguida y el resto se agrupa.
  if (timer === null) timer = window.setTimeout(() => void flush(), Math.max(0, lastSent + SEND_EVERY_MS - Date.now()));
}

async function stopWatching(geo: BackgroundGeolocationPlugin) {
  if (!watcherId) return;
  const id = watcherId;
  watcherId = null;
  await geo.removeWatcher({ id }).catch(() => undefined);
  await flush();
}

/**
 * Mantiene viva la jornada fuera de la pantalla. En el móvil, mientras haya jornada abierta,
 * un servicio en primer plano con aviso fijo sigue registrando la posición aunque se cierre la app.
 * En el escritorio avisa a la bandeja del sistema.
 */
export function NativeBridge({ state }: { state: JourneyState }) {
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    window.conformaEscritorio?.jornada(state);
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const plugins = await loadNative();
      if (!plugins || cancelled) return;
      const { geo, notifications } = plugins;

      if (state === "off") {
        watcherState = state;
        await stopWatching(geo);
        return;
      }
      // El aviso de jornada cambia con el estado: se rehace el vigilante con el texto nuevo.
      if (watcherId && watcherState === state) return;
      await stopWatching(geo);
      watcherState = state;

      // Android 13 y posteriores piden permiso para enseñar el aviso fijo.
      const permission = await notifications.checkPermissions().catch(() => ({ display: "granted" }));
      if (permission.display !== "granted") await notifications.requestPermissions().catch(() => undefined);
      if (cancelled) return;

      watcherId = await geo.addWatcher(
        {
          backgroundTitle: TITLES[state],
          backgroundMessage: "Conforma sigue registrando tu jornada aunque cierres la app.",
          requestPermissions: true,
          stale: false,
          distanceFilter: 100,
        },
        (location, error) => {
          if (error) {
            if (error.code === "NOT_AUTHORIZED") setDenied(true);
            return;
          }
          if (location) {
            setDenied(false);
            enqueue(location);
          }
        },
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [state]);

  if (!denied) return null;
  return (
    <div role="status" className="card mb-4 flex items-start gap-3 p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-muted text-ink">
        <MapPinIcon aria-hidden="true" weight="bold" className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">La ubicación está desactivada</p>
        <p className="mt-0.5 text-sm text-muted">Sin ella la jornada se para al cerrar la app y los desplazamientos no quedan registrados.</p>
        <button type="button" onClick={() => void loadNative().then((p) => p?.geo.openSettings())} className="btn btn-secondary btn-sm mt-3">
          Activar ubicación
        </button>
      </div>
    </div>
  );
}
