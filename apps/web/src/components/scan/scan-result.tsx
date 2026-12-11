"use client";

import { AREA_LABELS, scanStatusResponseSchema, type Area, type ScanStatusResponse } from "@conforma/core";
import { ArrowLeftIcon, CheckCircleIcon, CircleNotchIcon, WarningOctagonIcon } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { scoreTone } from "@/lib/score-tone";
import { site } from "@/lib/site";
import { SeverityBadge } from "../severity-badge";
import { ScoreRing } from "../ui/score-ring";

const POLL_MS = 2000;
const SCORED_AREAS: readonly Area[] = ["accessibility", "privacy", "ai", "security"];
const MAX_POLL_ERRORS = 5;

const STAGES = [
  { from: 0, label: "En cola" },
  { from: 5, label: "Comprobando robots.txt y la conexión" },
  { from: 10, label: "Abriendo la web en un navegador real" },
  { from: 25, label: "Analizando la accesibilidad de la portada" },
  { from: 45, label: "Revisando contacto, privacidad, accesibilidad y tienda" },
  { from: 90, label: "Calculando la puntuación" },
] as const;

type View =
  | { kind: "loading" }
  | { kind: "ok"; scan: ScanStatusResponse }
  | { kind: "not_found"; message: string }
  | { kind: "error"; message: string };

function stageIndex(scan: ScanStatusResponse): number {
  if (scan.status === "queued") return 0;
  let index = 1;
  STAGES.forEach((stage, i) => {
    if (scan.progress >= stage.from) index = i;
  });
  return Math.max(index, 1);
}

function errorMessage(body: unknown, fallback: string): string {
  if (typeof body === "object" && body !== null && typeof (body as { error?: unknown }).error === "string") {
    return (body as { error: string }).error;
  }
  return fallback;
}

export function ScanResult({ id, demo = false }: { id: string; demo?: boolean }) {
  const [view, setView] = useState<View>({ kind: "loading" });
  const errors = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    async function poll() {
      try {
        const response = await fetch(`/api/scan/${id}`, { cache: "no-store" });
        const body: unknown = await response.json().catch(() => null);
        if (cancelled) return;
        if (response.status === 404) {
          setView({ kind: "not_found", message: errorMessage(body, "No encontramos este análisis.") });
          return;
        }
        if (!response.ok) throw new Error(errorMessage(body, "Error del servidor"));
        const scan = scanStatusResponseSchema.parse(body);
        errors.current = 0;
        setView({ kind: "ok", scan });
        if (scan.status === "queued" || scan.status === "running") timer = window.setTimeout(poll, POLL_MS);
      } catch {
        if (cancelled) return;
        errors.current += 1;
        if (errors.current >= MAX_POLL_ERRORS) {
          setView({ kind: "error", message: "Hemos perdido la conexión con el servidor. Recarga la página para ver el estado." });
          return;
        }
        timer = window.setTimeout(poll, POLL_MS * errors.current);
      }
    }

    void poll();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [id]);

  return (
    <div className="container-page max-w-4xl py-12 sm:py-16">
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-ink">
        <ArrowLeftIcon aria-hidden="true" weight="bold" className="size-4" />
        Volver al inicio
      </Link>
      {demo ? <DemoNotice /> : null}
      {view.kind === "loading" ? <Pending domain={null} stage={0} progress={0} /> : null}
      {view.kind === "ok" && (view.scan.status === "queued" || view.scan.status === "running") ? (
        <Pending domain={view.scan.domain} stage={stageIndex(view.scan)} progress={view.scan.progress} />
      ) : null}
      {view.kind === "ok" && view.scan.status === "done" ? <Done scan={view.scan} /> : null}
      {view.kind === "ok" && view.scan.status === "failed" ? (
        <Failure title="No hemos podido terminar el análisis" message={view.scan.error ?? "Error desconocido."} />
      ) : null}
      {view.kind === "not_found" ? <Failure title="Análisis no encontrado" message={view.message} /> : null}
      {view.kind === "error" ? <Failure title="Sin conexión" message={view.message} /> : null}
      <p className="mt-12 border-t border-border pt-6 text-sm font-medium text-ink">{site.disclaimer}</p>
    </div>
  );
}

function Pending({ domain, stage, progress }: { domain: string | null; stage: number; progress: number }) {
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="estado-title" className="mt-6">
      <h1 id="estado-title" className="text-5xl text-ink sm:text-6xl">
        Analizando {domain ?? "tu web"}
      </h1>
      <p className="mt-3 text-lg text-muted">Suele tardar menos de un minuto. Puedes dejar esta página abierta.</p>

      <div className="mt-10">
        <div className="card p-6 sm:p-8">
          <div className="flex items-baseline justify-between gap-4">
            <p className="data-label">Progreso</p>
            <p className="font-mono text-2xl font-medium tabular-nums text-ink">{progress}%</p>
          </div>
          <div
            role="progressbar"
            aria-label="Progreso del análisis"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="mt-3 h-2 overflow-hidden rounded-full bg-surface-muted"
          >
            <motion.div
              className="h-full origin-left rounded-full bg-primary"
              initial={false}
              animate={{ scaleX: Math.max(progress, 2) / 100 }}
              transition={{ duration: reduce ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <ol className="mt-8 space-y-3" aria-live="polite">
            {STAGES.map((item, index) => {
              const state = index < stage ? "done" : index === stage ? "current" : "next";
              return (
                <li key={item.label} className="flex items-center gap-3 text-sm">
                  {state === "done" ? (
                    <CheckCircleIcon aria-hidden="true" weight="fill" className="size-5 text-primary" />
                  ) : state === "current" ? (
                    <CircleNotchIcon aria-hidden="true" weight="bold" className="size-5 animate-spin text-primary motion-reduce:animate-none" />
                  ) : (
                    <span aria-hidden="true" className="mx-1 block size-3 rounded-full border-2 border-border-strong" />
                  )}
                  <span className={state === "next" ? "text-muted" : "font-medium text-ink"}>
                    {item.label}
                    {state === "current" ? <span className="sr-only"> (en curso)</span> : null}
                    {state === "done" ? <span className="sr-only"> (hecho)</span> : null}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Done({ scan }: { scan: ScanStatusResponse }) {
  const score = scan.score ?? 0;
  const areas = SCORED_AREAS.map((area) => [area, scan.scoresByArea?.[area]] as const);

  return (
    <section aria-labelledby="resultado-title" className="mt-6">
      <p className="data-label">Resultado</p>
      <h1 id="resultado-title" className="mt-2 text-5xl text-ink sm:text-6xl">
        {scan.domain}
      </h1>

      <div className="mt-10 grid gap-6 md:grid-cols-[16rem_1fr]">
        <div className="card flex flex-col items-center justify-center p-6 text-center">
          <p className="data-label">Puntuación global</p>
          <div className="mt-4">
            <ScoreRing score={score} size={168} stroke={10} />
          </div>
        </div>
        <dl className="grid content-stretch gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-[var(--shadow-card)] sm:grid-cols-2">
          {areas.map(([area, value]) => (
            <div key={area} className="bg-surface p-5">
              <dt className="text-sm text-muted">{AREA_LABELS[area]}</dt>
              {value === undefined ? (
                <dd className="mt-2 text-sm text-muted">No incluida en este análisis</dd>
              ) : (
                <dd className={`mt-1 font-display text-5xl ${scoreTone(value)}`}>{value}</dd>
              )}
            </div>
          ))}
        </dl>
      </div>

      <h2 className="mt-14 text-2xl text-ink sm:text-3xl">
        {scan.topFindings.length ? "Los fallos más graves" : "No hemos encontrado fallos en lo analizado"}
      </h2>
      {scan.topFindings.length ? (
        <ol className="card mt-5 divide-y divide-border">
          {scan.topFindings.map((finding) => (
            <li key={finding.ruleId} className="grid gap-2 p-5 sm:grid-cols-[6rem_1fr] sm:gap-4 sm:p-6">
              <span>
                <SeverityBadge severity={finding.severity} />
              </span>
              <div className="min-w-0">
                <h3 className="text-lg text-ink">{finding.title}</h3>
                <p className="mt-1 text-sm text-muted">{finding.description}</p>
                <p className="mt-2 font-mono text-xs text-primary">{finding.legalBasis}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 max-w-[60ch] text-muted">
          El análisis automático detecta solo una parte de los posibles fallos. Una revisión manual puede encontrar otros.
        </p>
      )}

      {/* Fase 4: formulario de email con consentimiento para recibir el informe completo. */}
      <div className="theme-ink mt-10 rounded-[20px] bg-bg p-6 sm:p-8">
        <h2 className="text-2xl text-ink">El informe completo incluye cada elemento afectado y cómo corregirlo</h2>
        <p className="mt-2 text-muted">Muy pronto podrás recibirlo por email desde esta misma página.</p>
      </div>
    </section>
  );
}

function DemoNotice() {
  return (
    <p className="mt-6 rounded-xl border border-border bg-surface-muted px-4 py-3 text-sm text-muted">
      <span className="font-semibold text-ink">Modo de ejemplo.</span> Este resultado está simulado con datos de muestra: no
      se ha visitado ninguna web. <Link href="/ejemplos" className="font-medium text-primary underline-offset-4 hover:underline">Ver más ejemplos</Link>
    </p>
  );
}

function Failure({ title, message }: { title: string; message: string }) {
  return (
    <section aria-labelledby="error-title" className="mt-6" role="alert">
      <WarningOctagonIcon aria-hidden="true" weight="duotone" className="size-12 text-critical" />
      <h1 id="error-title" className="mt-4 text-5xl text-ink">
        {title}
      </h1>
      <p className="mt-3 max-w-[60ch] text-lg text-muted">{message}</p>
      <Link href="/#analizar" className="btn btn-primary mt-8">
        Analizar otra vez
      </Link>
    </section>
  );
}
