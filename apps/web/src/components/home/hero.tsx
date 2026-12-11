import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { CSSProperties } from "react";
import { LiveBoard } from "./live-board";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

const PROMISES = ["Fichaje desde el móvil", "Funciona sin cobertura", "Registro listo para la Inspección"] as const;

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="grain relative overflow-hidden">
      <div aria-hidden="true" className="topo pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_40%,transparent_95%)]" />

      <div className="container-page relative pb-20 pt-16 sm:pt-24">
        <div className="text-center">
          <h1
            id="hero-title"
            style={order(1)}
            className="enter mx-auto max-w-5xl text-[2.9rem] leading-[0.95] text-ink sm:text-7xl lg:text-[5.75rem]"
          >
            El control horario para equipos <em className="text-primary">que nunca están en la oficina.</em>
          </h1>

          <p style={order(2)} className="enter mx-auto mt-7 max-w-xl text-lg text-muted sm:text-xl">
            Tus técnicos fichan desde el móvil en casa del cliente, registran cada desplazamiento y tú lo ves todo en
            directo.
          </p>

          <div style={order(3)} className="enter mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/demo" className="btn btn-primary group min-h-12 px-6">
              Ver la demo
              <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
            <Link href="/#fichar" className="btn btn-secondary min-h-12 px-6">
              Probar a fichar
            </Link>
          </div>

          <ul style={order(4)} className="enter mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted">
            {PROMISES.map((promise) => (
              <li key={promise} className="flex items-center gap-1.5">
                <CheckIcon aria-hidden="true" weight="bold" className="size-3.5 text-primary" />
                {promise}
              </li>
            ))}
          </ul>
        </div>

        <div style={order(5)} className="enter mx-auto mt-20 max-w-6xl">
          <LiveBoard />
        </div>
      </div>
    </section>
  );
}
