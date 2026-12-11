import { Reveal } from "../ui/reveal";

type Tone = "work" | "travel" | "pause" | "off";

interface Entry {
  time: string;
  tone: Tone;
  event: string;
  detail: string;
}

interface Trade {
  title: string;
  subtitle: string;
  entries: readonly Entry[];
}

const DOT: Record<Tone, string> = {
  work: "bg-check",
  travel: "bg-accent",
  pause: "bg-medium",
  off: "bg-border-strong",
};

const TRADES: readonly Trade[] = [
  {
    title: "Soporte informático",
    subtitle: "Técnica con clientes en dos ciudades",
    entries: [
      { time: "08:02", tone: "work", event: "Entrada", detail: "Oficina · Madrid" },
      { time: "08:40", tone: "travel", event: "Desplazamiento", detail: "A-3 · 356 km" },
      { time: "12:15", tone: "work", event: "En cliente", detail: "Valencia" },
      { time: "18:30", tone: "off", event: "Salida", detail: "9 h 12 min" },
    ],
  },
  {
    title: "Transporte",
    subtitle: "Conductor de reparto regional",
    entries: [
      { time: "06:30", tone: "work", event: "Entrada", detail: "Nave · Zaragoza" },
      { time: "07:05", tone: "travel", event: "Ruta", detail: "A-23 · 74 km" },
      { time: "11:20", tone: "pause", event: "Pausa", detail: "45 min · Huesca" },
      { time: "15:10", tone: "off", event: "Salida", detail: "8 h 40 min" },
    ],
  },
  {
    title: "Fotografía y audiovisual",
    subtitle: "Rodaje fuera de la ciudad",
    entries: [
      { time: "07:15", tone: "travel", event: "Salida a rodaje", detail: "Tren · Sevilla" },
      { time: "09:05", tone: "work", event: "En localización", detail: "Córdoba" },
      { time: "14:00", tone: "pause", event: "Pausa", detail: "1 h" },
      { time: "20:45", tone: "off", event: "Salida", detail: "11 h 30 min" },
    ],
  },
  {
    title: "Instalaciones",
    subtitle: "Instalador con varias obras al día",
    entries: [
      { time: "08:00", tone: "work", event: "Entrada", detail: "Obra · Bilbao" },
      { time: "11:30", tone: "travel", event: "Cambio de obra", detail: "Getxo · 18 km" },
      { time: "12:05", tone: "work", event: "En obra", detail: "Getxo" },
      { time: "17:00", tone: "off", event: "Salida", detail: "8 h 15 min" },
    ],
  },
];

/** Cuatro jornadas reales de oficios distintos, en vez de una franja de logotipos. */
export function SectorsStrip() {
  return (
    <section id="sectores" aria-labelledby="dia-title" className="scroll-mt-20 border-y border-border bg-surface">
      <div className="container-page py-20 sm:py-24">
        <Reveal>
          <h2 id="dia-title" className="max-w-3xl text-[2.5rem] text-ink sm:text-5xl md:text-[3.5rem]">
            Un día normal de tu equipo, <em className="text-primary">fichado sin pensar en ello.</em>
          </h2>
        </Reveal>

        <ul className="mt-14 grid gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {TRADES.map((trade, index) => (
            <li key={trade.title} className="border-l border-border pl-6 pr-4">
              <Reveal delay={index * 0.08}>
                <h3 className="text-lg text-ink">{trade.title}</h3>
                <p className="mt-1 text-sm text-muted">{trade.subtitle}</p>
                <ol className="mt-6 space-y-4">
                  {trade.entries.map((entry) => (
                    <li key={entry.time} className="grid grid-cols-[3.25rem_auto_1fr] items-baseline gap-x-2.5">
                      <span className="font-mono text-xs text-muted">{entry.time}</span>
                      <span aria-hidden="true" className={`size-1.5 translate-y-[-1px] rounded-full ${DOT[entry.tone]}`} />
                      <span>
                        <span className="block text-sm font-medium text-ink">{entry.event}</span>
                        <span className="block text-xs text-muted">{entry.detail}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
