import { ArrowRightIcon, CircleNotchIcon, WarningOctagonIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { scoreTone } from "@/lib/score-tone";
import { isDemoMode } from "@/lib/server/data-source";
import { scanRepository, type ScanListItem } from "@/lib/server/scans";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Análisis de ejemplo",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

export default async function ExamplesPage() {
  if (!isDemoMode()) notFound();
  const scans = await scanRepository().list(30);

  return (
    <PageShell>
      <div className="container-page max-w-5xl py-12 sm:py-16">
        <h1 className="mt-5 text-5xl text-ink sm:text-6xl">
          Análisis <em>de ejemplo</em>
        </h1>
        <p className="mt-4 max-w-[62ch] text-lg text-muted">
          Webs ficticias con resultados de muestra para ver la app sin base de datos. Los análisis que lances desde el
          formulario también aparecen aquí hasta que reinicies el servidor.
        </p>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {scans.map((scan) => (
            <li key={scan.id}>
              <ScanCard scan={scan} />
            </li>
          ))}
        </ul>

        <div className="mt-12 flex flex-wrap items-center gap-4">
          <Link href="/#analizar" className="btn btn-primary">
            Probar con otra web
          </Link>
          <p className="text-sm text-muted">El resultado se simula a partir del dominio: el mismo dominio da siempre lo mismo.</p>
        </div>
        <p className="mt-12 border-t border-border pt-6 text-sm font-medium text-ink">{site.disclaimer}</p>
      </div>
    </PageShell>
  );
}

function ScanCard({ scan }: { scan: ScanListItem }) {
  return (
    <Link
      href={`/scan/${scan.id}`}
      className="card group flex h-full items-center gap-5 p-5 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:shadow-lift sm:p-6"
    >
      <ScoreMark scan={scan} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-base font-medium text-ink">{scan.domain}</p>
        <p className="mt-1 text-sm text-muted">
          {scan.sector ?? "Análisis propio"} · <time dateTime={scan.createdAt}>{dateFormat.format(new Date(scan.createdAt))}</time>
        </p>
        <p className="mt-2 text-sm text-ink">{summary(scan)}</p>
      </div>
      <ArrowRightIcon
        aria-hidden="true"
        weight="bold"
        className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
      />
    </Link>
  );
}

function ScoreMark({ scan }: { scan: ScanListItem }) {
  const box = "flex size-16 shrink-0 flex-col items-center justify-center rounded-xl bg-surface-muted";
  if (scan.status === "done" && scan.score !== null) {
    return (
      <div className={box}>
        <span className={`font-display text-3xl leading-none ${scoreTone(scan.score)}`}>{scan.score}</span>
        <span className="mt-1 text-[0.65rem] text-muted">/100</span>
      </div>
    );
  }
  if (scan.status === "failed") {
    return (
      <div className={box}>
        <WarningOctagonIcon aria-hidden="true" weight="duotone" className="size-7 text-critical" />
      </div>
    );
  }
  return (
    <div className={box}>
      <CircleNotchIcon aria-hidden="true" weight="bold" className="size-6 animate-spin text-primary motion-reduce:animate-none" />
    </div>
  );
}

function summary(scan: ScanListItem): string {
  if (scan.status === "failed") return "No se pudo analizar";
  if (scan.status !== "done") return "Análisis en curso";
  if (scan.findings === 0) return "Sin fallos en lo analizado";
  const total = `${scan.findings} ${scan.findings === 1 ? "fallo" : "fallos"}`;
  return scan.critical ? `${total}, ${scan.critical} ${scan.critical === 1 ? "crítico" : "críticos"}` : total;
}
