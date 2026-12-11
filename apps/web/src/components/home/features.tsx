import type { Icon } from "@phosphor-icons/react";
import { BellIcon, CarProfileIcon, ClockIcon, MapPinIcon, ShieldCheckIcon, WifiSlashIcon } from "@phosphor-icons/react/dist/ssr";
import { Reveal } from "../ui/reveal";
import { SectionHeading } from "../ui/section-heading";
import { SpotlightCard } from "../ui/spotlight-card";

interface Feature {
  icon: Icon;
  title: string;
  text: string;
  wide?: boolean;
  full?: boolean;
}

const FEATURES: readonly Feature[] = [
  {
    icon: CarProfileIcon,
    title: "Desplazamientos y kilómetros",
    text: "Origen, destino, medio de transporte y kilómetros de cada viaje. El tiempo de trayecto por trabajo cuenta como jornada y queda separado para liquidar dietas.",
    wide: true,
  },
  {
    icon: MapPinIcon,
    title: "Ubicación solo al fichar",
    text: "Sabes dónde empezó y acabó la jornada, sin seguir a nadie durante el día.",
  },
  {
    icon: WifiSlashIcon,
    title: "Sin cobertura, también",
    text: "En un sótano o en carretera, el fichaje se guarda y se envía al recuperar señal.",
  },
  {
    icon: ClockIcon,
    title: "Pausas y horas extra",
    text: "Cada pausa registrada y el exceso de jornada calculado semana a semana.",
  },
  {
    icon: BellIcon,
    title: "Avisos que importan",
    text: "Quién no ha fichado, quién lleva demasiadas horas y qué viaje sigue abierto.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Listo para la Inspección",
    text: "Registro diario con inicio y fin de jornada, conservado 4 años y exportable en PDF o Excel cuando te lo pidan.",
    full: true,
  },
];

export function Features() {
  return (
    <section id="producto" aria-labelledby="producto-title" className="container-page py-24 sm:py-32">
      <SectionHeading
        id="producto-title"
        title={
          <>
            Pensado para quien <em>no tiene oficina fija</em>
          </>
        }
      />

      <ul className="mt-16 grid gap-4 md:grid-cols-3">
        {FEATURES.map(({ icon: FeatureIcon, title, text, wide, full }, index) => (
          <li key={title} className={full ? "md:col-span-3" : wide ? "md:col-span-2" : undefined}>
            <Reveal delay={(index % 3) * 0.08} className="h-full">
              <SpotlightCard className="group h-full p-7">
                <span className="grid size-11 place-items-center rounded-xl border border-border bg-surface-muted text-ink transition-colors duration-500 group-hover:border-primary/30 group-hover:bg-primary-soft group-hover:text-primary">
                  <FeatureIcon aria-hidden="true" weight="duotone" className="size-5" />
                </span>
                <h3 className="mt-10 text-xl text-ink">{title}</h3>
                <p className="mt-2 max-w-md text-[0.95rem] text-muted">{text}</p>
              </SpotlightCard>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
