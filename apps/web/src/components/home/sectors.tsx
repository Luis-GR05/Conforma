import Image from "next/image";
import { PHOTOS } from "@/lib/images";
import { Reveal } from "../ui/reveal";
import { SectionHeading } from "../ui/section-heading";

const SECTORS = [
  { photo: PHOTOS.it, title: "Informática y consultoría", text: "Técnicos que pasan la semana entre clientes de distintas ciudades." },
  { photo: PHOTOS.transport, title: "Transporte y logística", text: "Conductores con jornadas largas, rutas y tiempos de espera." },
  { photo: PHOTOS.photo, title: "Fotografía y audiovisual", text: "Rodajes y sesiones fuera de horario, con viajes de ida y vuelta." },
] as const;

export function Sectors() {
  return (
    <section id="equipos" aria-labelledby="sectores-title" className="container-page py-24 sm:py-32">
      <SectionHeading
        id="sectores-title"
        title={
          <>
            Para equipos que <em>se mueven</em>
          </>
        }
        description="Si tu gente trabaja en carretera, en casa de clientes o en otra ciudad, el reloj de la oficina no te sirve."
      />

      <ul className="mt-16 grid gap-4 md:grid-cols-3">
        {SECTORS.map((sector, index) => (
          <li key={sector.title}>
            <Reveal delay={index * 0.1}>
              <article className="group relative aspect-[3/4] overflow-hidden rounded-[24px] bg-ink">
                <Image
                  src={sector.photo.src}
                  alt={sector.photo.alt}
                  fill
                  quality={85}
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <h3 className="text-xl">{sector.title}</h3>
                  <p className="mt-2 max-h-0 overflow-hidden text-sm text-white/80 opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:max-h-24 group-hover:opacity-100 max-md:max-h-24 max-md:opacity-100">
                    {sector.text}
                  </p>
                </div>
              </article>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
