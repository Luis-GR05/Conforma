import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { site } from "@/lib/site";
import { Reveal } from "../ui/reveal";

export function ClosingCta() {
  return (
    <section id="contacto" aria-labelledby="cta-title" className="container-page scroll-mt-20 pb-8">
      <Reveal>
        <div className="theme-ink grain relative overflow-hidden rounded-[32px] bg-bg px-6 py-24 text-center sm:px-12 sm:py-32">
          <div aria-hidden="true" className="topo absolute inset-0" />
          <div className="relative">
            <h2 id="cta-title" className="mx-auto max-w-4xl text-5xl text-ink sm:text-7xl md:text-8xl">
              Tu equipo en ruta, <em className="text-primary">y tú tranquilo.</em>
            </h2>
            <p className="mx-auto mt-6 max-w-md text-lg text-muted">Alta en 5 minutos. Tu equipo fichando hoy mismo.</p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/descargar" className="btn btn-primary group min-h-12 px-6">
                Descargar la app
                <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
              <a href={`mailto:${site.contactEmail}`} className="btn btn-secondary min-h-12 px-6">
                Hablar con nosotros
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
