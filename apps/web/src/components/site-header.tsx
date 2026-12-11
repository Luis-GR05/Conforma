import Link from "next/link";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { ScrollProgress } from "./scroll-progress";
import { ThemeToggle } from "./theme-toggle";

export const NAV_ITEMS = [
  { href: "/#como-funciona", label: "Cómo funciona" },
  { href: "/#producto", label: "Producto" },
  { href: "/#sectores", label: "Sectores" },
  { href: "/#normativa", label: "Normativa" },
  { href: "/#contacto", label: "Contacto" },
] as const;

export function SiteHeader() {
  const items = NAV_ITEMS;
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-bg/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-0.5">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-full px-3.5 py-2 text-sm text-muted transition-colors hover:bg-surface-muted hover:text-ink"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Link href="/entrar" className="hidden rounded-full px-3.5 py-2 text-sm text-muted transition-colors hover:text-ink md:inline-flex">
            Entrar
          </Link>
          <Link href="/descargar" className="btn btn-ink hidden min-h-9 px-4 py-2 text-sm md:inline-flex">
            Descargar la app
          </Link>
          <MobileNav items={items} />
        </div>
      </div>
      <ScrollProgress />
    </header>
  );
}
