"use client";

import { scanUrlSchema } from "@conforma/core";
import { ArrowRightIcon, CircleNotchIcon, GlobeIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CTA_LABEL } from "@/lib/site";
import { createInvisibleChallenge } from "@/lib/turnstile";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const GENERIC_ERROR = "No hemos podido iniciar el análisis. Inténtalo de nuevo en unos minutos.";

type Challenge = Awaited<ReturnType<typeof createInvisibleChallenge>>;

export function ScanForm() {
  const router = useRouter();
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const challengeRef = useRef<Challenge | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!SITE_KEY || !turnstileRef.current) return;
    let cancelled = false;
    createInvisibleChallenge(turnstileRef.current, SITE_KEY)
      .then((challenge) => {
        if (cancelled) challenge.destroy();
        else challengeRef.current = challenge;
      })
      .catch(() => {
        // Si el script no carga, el servidor rechazará el envío con un mensaje claro.
      });
    return () => {
      cancelled = true;
      challengeRef.current?.destroy();
      challengeRef.current = null;
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const raw = new FormData(event.currentTarget).get("url");
    const parsed = scanUrlSchema.safeParse(typeof raw === "string" ? raw : "");
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? GENERIC_ERROR);
      inputRef.current?.focus();
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const turnstileToken = challengeRef.current ? await challengeRef.current.getToken() : "";
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: parsed.data, turnstileToken }),
      });
      const body: unknown = await response.json().catch(() => null);
      if (response.ok && isScanCreated(body)) {
        router.push(`/scan/${body.id}`);
        return;
      }
      setError(errorMessage(body) ?? GENERIC_ERROR);
    } catch {
      setError(GENERIC_ERROR);
    }
    setSubmitting(false);
    inputRef.current?.focus();
  }

  const describedBy = error ? `${hintId} ${errorId}` : hintId;

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Analizar una web" className="w-full">
      <label htmlFor={inputId} className="sr-only">
        Dirección de tu web
      </label>
      <div className="group flex flex-col gap-2 rounded-[22px] border border-border bg-surface p-1.5 shadow-lift transition-[border-color,box-shadow] duration-300 focus-within:border-primary/60 focus-within:shadow-[0_0_0_4px_var(--primary-soft)] has-[[aria-invalid=true]]:border-critical sm:flex-row sm:items-center sm:rounded-full">
        <span aria-hidden="true" className="hidden pl-3.5 text-muted sm:block">
          <GlobeIcon className="size-5" />
        </span>
        <input
          ref={inputRef}
          id={inputId}
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="www.tunegocio.es"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="min-h-12 w-full flex-1 rounded-full bg-transparent px-4 text-base text-ink outline-none placeholder:text-muted/70 sm:px-2"
        />
        <button type="submit" disabled={submitting} className="btn btn-primary min-h-12 shrink-0 px-6">
          {submitting ? (
            <>
              <CircleNotchIcon aria-hidden="true" className="size-5 animate-spin" weight="bold" />
              Iniciando
            </>
          ) : (
            <>
              {CTA_LABEL}
              <ArrowRightIcon aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" weight="bold" />
            </>
          )}
        </button>
      </div>
      <p id={hintId} className="sr-only">
        Sin registro. Solo analizamos páginas públicas y respetamos robots.txt.
      </p>
      <p id={errorId} role="alert" className="mt-3 text-sm font-medium text-critical empty:mt-0">
        {error}
      </p>
      <div ref={turnstileRef} className="mt-2 empty:hidden" />
    </form>
  );
}

function isScanCreated(body: unknown): body is { id: string } {
  return typeof body === "object" && body !== null && typeof (body as { id?: unknown }).id === "string";
}

function errorMessage(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const message = (body as { error?: unknown }).error;
  return typeof message === "string" ? message : null;
}
