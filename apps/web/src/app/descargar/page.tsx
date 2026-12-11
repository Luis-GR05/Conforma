import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { DownloadOptions } from "./download-options";

export const metadata: Metadata = {
  title: "Descargar la app",
  description: "Instala Conforma en el móvil, la tableta o el ordenador y empieza a fichar.",
};

export default function DownloadPage() {
  return (
    <PageShell>
      <section className="container-page py-16 sm:py-24">
        <h1 className="max-w-3xl text-5xl text-ink sm:text-6xl lg:text-7xl">
          Descarga Conforma <em className="text-primary">en tu dispositivo.</em>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          La misma app en el móvil, la tableta y el ordenador. Se instala en segundos, abre directamente en el acceso y no ocupa casi espacio.
        </p>
        <DownloadOptions />
      </section>
    </PageShell>
  );
}
