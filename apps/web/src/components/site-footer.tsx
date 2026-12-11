import Link from "next/link";
import { site } from "@/lib/site";
import { Logo } from "./logo";

const LEGAL_LINKS = [
  { href: "/aviso-legal", label: "Aviso legal" },
  { href: "/privacidad", label: "Política de privacidad" },
  { href: "/cookies", label: "Política de cookies" },
  { href: "/accesibilidad", label: "Declaración de accesibilidad" },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr]">
        <div className="max-w-md">
          <Logo />
          <p className="mt-4 text-sm text-muted">
            Control horario y registro de jornada para empresas con equipos que se desplazan.
          </p>
                  </div>
        <nav aria-label="Información legal">
          <h2 className="font-sans text-sm font-medium tracking-normal text-ink">Legal</h2>
          <ul className="mt-3 space-y-1">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-block py-1.5 text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-2 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Conforma. Sin cookies de seguimiento.</p>
          <p>
            Contacto:{" "}
            <a className="link" href={`mailto:${site.contactEmail}`}>
              {site.contactEmail}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
