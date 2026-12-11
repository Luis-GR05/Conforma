import type { ReactNode } from "react";
import { Reveal } from "../ui/reveal";
import { SectionHeading } from "../ui/section-heading";
import { ExportDemo, TapDemo, TripDemo } from "./how-it-works-demos";

interface Step {
  title: string;
  text: string;
  demo: ReactNode;
}

const STEPS: readonly Step[] = [
  {
    title: "Fichan con un toque",
    text: "Desde el móvil, en la oficina o en casa del cliente. La ubicación se guarda solo al fichar.",
    demo: <TapDemo />,
  },
  {
    title: "Cada viaje cuenta",
    text: "Los desplazamientos de trabajo suman tiempo de jornada y kilómetros, sin hojas aparte.",
    demo: <TripDemo />,
  },
  {
    title: "Tú lo tienes todo",
    text: "Horas, pausas y viajes de todo el equipo en un panel, y el registro listo para exportar.",
    demo: <ExportDemo />,
  },
];

export function HowItWorks() {
  return (
    <section id="como-funciona" aria-labelledby="como-funciona-title" className="container-page py-24 sm:py-32">
      <SectionHeading
        id="como-funciona-title"
        title={
          <>
            Fichar, viajar, <em>y olvidarse</em>
          </>
        }
        description="Tres pasos. Ni papeles los lunes ni hojas de cálculo a fin de mes."
      />

      <ol className="mt-16 grid gap-4 lg:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="min-w-0">
            <Reveal delay={index * 0.1} className="h-full">
              <div className="card group flex h-full flex-col overflow-hidden">
                <div className="relative flex min-h-64 items-center justify-center overflow-hidden border-b border-border bg-surface-muted/60 p-6 sm:p-8">
                  <div aria-hidden="true" className="topo absolute inset-0 opacity-[0.06] transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110" />
                  <div className="relative w-full min-w-0 max-w-xs">{step.demo}</div>
                </div>
                <div className="p-7">
                  <p className="font-mono text-xs text-primary">0{index + 1}</p>
                  <h3 className="mt-2 text-xl text-ink">{step.title}</h3>
                  <p className="mt-2 text-[0.95rem] text-muted">{step.text}</p>
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
