import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { PhoneClock } from "../ui/phone-clock";
import { Reveal } from "../ui/reveal";

const STEPS = ["Ficha la entrada", "Inicia un desplazamiento a Valencia", "Abre el panel y búscate en el equipo"] as const;

export function TryIt() {
  return (
    <section id="fichar" aria-labelledby="fichar-title" className="container-page">
      <div className="theme-ink grain relative overflow-hidden rounded-[32px] bg-bg">
        <div aria-hidden="true" className="topo absolute inset-0" />
        <div className="relative grid items-center gap-14 px-6 py-16 sm:px-12 lg:grid-cols-[1fr_auto] lg:gap-20 lg:px-20 lg:py-24">
          <Reveal>
            <h2 id="fichar-title" className="text-5xl text-ink sm:text-6xl lg:text-7xl">
              Ficha desde aquí, <em className="text-primary">míralo en el panel</em>
            </h2>
            <p className="mt-6 max-w-md text-lg text-muted">
              Este móvil es la app real de la demo. Lo que fiches aparece al momento en el panel del responsable.
            </p>
            <ol className="mt-8 space-y-3">
              {STEPS.map((step, index) => (
                <li key={step} className="flex items-center gap-3 text-ink">
                  <span className="grid size-7 place-items-center rounded-full border border-border font-mono text-xs text-muted">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <Link href="/demo" className="btn btn-primary group mt-10">
              Abrir el panel
              <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
          <Reveal delay={0.15} className="min-w-0">
            <PhoneClock />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
