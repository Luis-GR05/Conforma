import { scanIdSchema } from "@conforma/core";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { ScanResult } from "@/components/scan/scan-result";
import { isDemoMode } from "@/lib/server/data-source";

export const metadata: Metadata = {
  title: "Resultado del análisis",
  robots: { index: false, follow: false },
};

export default async function ScanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!scanIdSchema.safeParse(id).success) notFound();

  return (
    <PageShell>
      <ScanResult id={id} demo={isDemoMode()} />
    </PageShell>
  );
}
