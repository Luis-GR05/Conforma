import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { DownloadOptions } from "./download-options";

export const metadata: Metadata = {
  title: "Descargar la app",
  description: "Descarga Conforma para Android, Windows y Mac. La jornada sigue registrándose aunque cierres la app.",
};

export default function DownloadPage() {
  return (
    <PageShell>
      <section className="container-page py-16 sm:py-24">
        <h1 className="max-w-3xl text-5xl text-ink sm:text-6xl lg:text-7xl">
          Descarga Conforma <em className="text-primary">en tu dispositivo.</em>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          App nativa para Android, Windows y Mac. Ficha desde el móvil o el ordenador y la jornada sigue en marcha en segundo plano, aunque cierres la app o bloquees la pantalla.
        </p>
        <DownloadOptions />
      </section>
    </PageShell>
  );
}
