import { CountUp } from "../ui/count-up";
import { Reveal } from "../ui/reveal";

const FACTS = [
  { value: 2019, suffix: "", label: "Año desde el que registrar la jornada es obligatorio para todas las empresas" },
  { value: 4, suffix: " años", label: "Tiempo que hay que conservar los registros, a disposición de la Inspección" },
  { value: 100, suffix: " %", label: "Digital, con historial de cambios, para el registro electrónico que prepara el Gobierno" },
] as const;

export function LawBand() {
  return (
    <section id="normativa" aria-labelledby="ley-title" className="scroll-mt-20 border-y border-border bg-surface">
      <div className="container-page grid gap-12 py-20 lg:grid-cols-[1fr_2fr] lg:gap-20">
        <Reveal>
          <h2 id="ley-title" className="text-4xl text-ink sm:text-5xl">
            Lo que pide <em>la ley</em>
          </h2>
          <p className="mt-4 text-muted">Artículo 34.9 del Estatuto de los Trabajadores.</p>
        </Reveal>
        <dl className="grid gap-px overflow-hidden rounded-[20px] border border-border bg-border sm:grid-cols-3">
          {FACTS.map((fact, index) => (
            <Reveal key={fact.label} delay={index * 0.08} className="bg-surface p-6">
              <dt className="sr-only">{fact.label}</dt>
              <dd>
                <span className="font-display text-5xl text-ink">
                  <CountUp to={fact.value} from={fact.value > 1000 ? fact.value - 25 : 0} />
                  {fact.suffix}
                </span>
                <span className="mt-3 block text-sm text-muted">{fact.label}</span>
              </dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
