"use client";

interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  execution: "render" | "execute";
  appearance: "always" | "execute" | "interaction-only";
  language?: string;
  callback: (token: string) => void;
  "error-callback": () => void;
  "expired-callback": () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  execute: (widgetId: string) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<TurnstileApi> | null = null;

export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile_unavailable")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("turnstile_load_failed"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Widget invisible: se ejecuta al enviar y devuelve un token de un solo uso. */
export async function createInvisibleChallenge(container: HTMLElement, sitekey: string) {
  const api = await loadTurnstile();
  let pending: { resolve: (token: string) => void; reject: (error: Error) => void } | null = null;

  const widgetId = api.render(container, {
    sitekey,
    action: "scan",
    execution: "execute",
    appearance: "interaction-only",
    language: "es",
    callback: (token) => pending?.resolve(token),
    "error-callback": () => pending?.reject(new Error("turnstile_error")),
    "expired-callback": () => api.reset(widgetId),
  });

  return {
    getToken(): Promise<string> {
      return new Promise<string>((resolve, reject) => {
        pending = { resolve, reject };
        api.reset(widgetId);
        api.execute(widgetId);
      });
    },
    destroy() {
      api.remove(widgetId);
    },
  };
}
