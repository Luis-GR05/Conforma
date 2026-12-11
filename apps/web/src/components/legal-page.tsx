import type { ReactNode } from "react";
import { PageShell } from "./page-shell";

interface LegalPageProps {
  title: string;
  updated: { iso: string; label: string };
  children: ReactNode;
}

export function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <PageShell>
      <article className="container-page max-w-3xl py-16">
        <h1 className="text-5xl text-ink">{title}</h1>
        <p className="mt-3 text-sm text-muted">
          Última actualización: <time dateTime={updated.iso}>{updated.label}</time>
        </p>
        <div className="prose-legal mt-8 text-ink">{children}</div>
      </article>
    </PageShell>
  );
}
