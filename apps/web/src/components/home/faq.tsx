import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import { site } from "@/lib/site";
import { SectionHeading } from "../ui/section-heading";

const QUESTIONS = [
  {
    q: "¿Mis empleados necesitan instalar algo?",
    a: "Se descargan la app en el móvil desde nuestra web y entran con el correo y la contraseña que les da la empresa. También funciona desde el navegador. No hace falta ningún aparato en la oficina.",
  },
  {
    q: "¿Se sigue a los empleados por GPS todo el día?",
    a: "No. La ubicación se guarda solo en el momento de fichar o de cerrar un desplazamiento, y el empleado lo ve en cada fichaje.",
  },
  {
    q: "¿El tiempo de viaje cuenta como jornada?",
    a: "Los desplazamientos por trabajo entre clientes o ciudades se registran como tiempo de trabajo y aparecen separados, para que apliques lo que diga tu convenio.",
  },
  {
    q: "¿Qué pasa si no hay cobertura?",
    a: "El fichaje se guarda en el móvil con su hora real y se envía en cuanto vuelve la conexión.",
  },
  {
    q: "¿Sirve ante una inspección de trabajo?",
    a: "Sí. Guarda el inicio y el fin de cada jornada, las pausas y cualquier corrección con su autor, durante 4 años, y lo exportas en un clic.",
  },
] as const;

export function Faq() {
  return (
    <section id="preguntas" aria-labelledby="preguntas-title" className="container-page py-24 sm:py-32">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            id="preguntas-title"
            align="left"
            title={
              <>
                Lo que <em>nos suelen preguntar</em>
              </>
            }
            description={
              <>
                ¿Otra duda? Escríbenos a{" "}
                <a className="link" href={`mailto:${site.contactEmail}`}>
                  {site.contactEmail}
                </a>
              </>
            }
          />
        </div>
        <div className="divide-y divide-border border-y border-border">
          {QUESTIONS.map((item) => (
            <details key={item.q} className="faq-item group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-lg font-medium text-ink transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-open:rotate-45 group-open:bg-primary-soft motion-reduce:transition-none">
                  <PlusIcon aria-hidden="true" weight="bold" className="size-3.5 text-primary" />
                </span>
              </summary>
              <p className="max-w-[58ch] pb-6 text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
