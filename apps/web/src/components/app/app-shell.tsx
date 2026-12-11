"use client";

import {
  BuildingsIcon,
  ChartBarIcon,
  ClockCounterClockwiseIcon,
  ClockIcon,
  HouseIcon,
  PathIcon,
  SignOutIcon,
  UserIcon,
  UsersThreeIcon,
  type Icon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoMark, Wordmark } from "../logo";
import { RegisterServiceWorker } from "./install";

export type AppRole = "admin" | "empresa" | "cliente";

interface NavItem {
  href: string;
  label: string;
  icon: Icon;
}

const NAV: Record<AppRole, readonly NavItem[]> = {
  cliente: [
    { href: "/app", label: "Hoy", icon: HouseIcon },
    { href: "/app/historial", label: "Historial", icon: ClockCounterClockwiseIcon },
    { href: "/app/viajes", label: "Viajes", icon: PathIcon },
    { href: "/app/perfil", label: "Perfil", icon: UserIcon },
  ],
  empresa: [
    { href: "/app", label: "Hoy", icon: HouseIcon },
    { href: "/app/equipo", label: "Equipo", icon: UsersThreeIcon },
    { href: "/app/jornadas", label: "Jornadas", icon: ClockIcon },
    { href: "/app/viajes", label: "Viajes", icon: PathIcon },
    { href: "/app/estadisticas", label: "Estadísticas", icon: ChartBarIcon },
  ],
  admin: [
    { href: "/app", label: "Inicio", icon: HouseIcon },
    { href: "/app/empresas", label: "Empresas", icon: BuildingsIcon },
    { href: "/app/perfil", label: "Perfil", icon: UserIcon },
  ],
};

const ROLE_LABEL: Record<AppRole, string> = { admin: "Administrador", empresa: "Empresa", cliente: "Cliente" };

interface AppShellProps {
  role: AppRole;
  userName: string;
  companyName: string | null;
  logout: () => Promise<void>;
  children: ReactNode;
}

function isActive(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Marco de la app. En móvil: cabecera corta y pestañas abajo, como una app instalada.
 * En tableta horizontal y ordenador: barra lateral.
 */
export function AppShell({ role, userName, companyName, logout, children }: AppShellProps) {
  const pathname = usePathname();
  const items = NAV[role];
  const initials = userName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[248px_1fr]">
      <RegisterServiceWorker />

      <aside className="hidden border-r border-border bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="px-6 pb-4 pt-6">
          <Link href="/app" aria-label="Inicio de la app">
            <Wordmark className="h-6 w-auto" />
          </Link>
          {companyName ? <p className="mt-3 truncate text-sm text-muted">{companyName}</p> : null}
        </div>
        <nav aria-label="Secciones" className="flex-1 space-y-0.5 px-3">
          {items.map(({ href, label, icon: NavIcon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${active ? "bg-surface-muted font-medium text-ink" : "text-muted hover:bg-surface-muted hover:text-ink"}`}
              >
                <NavIcon aria-hidden="true" weight={active ? "fill" : "regular"} className="size-[18px]" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-3">
          <Link href="/app/perfil" className="flex items-center gap-3 rounded-lg p-2 hover:bg-surface-muted">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary">{initials}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-ink">{userName}</span>
              <span className="block text-xs text-muted">{ROLE_LABEL[role]}</span>
            </span>
          </Link>
          <form action={logout}>
            <button type="submit" className="mt-1 flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted hover:bg-surface-muted hover:text-ink">
              <SignOutIcon aria-hidden="true" className="size-[18px]" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-border bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl lg:hidden">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <Link href="/app" aria-label="Inicio de la app" className="flex items-center gap-2.5">
              <LogoMark className="size-7" />
              <span className="max-w-[55vw] truncate text-sm font-semibold text-ink">{companyName ?? "Conforma"}</span>
            </Link>
            <Link
              href="/app/perfil"
              aria-label="Tu perfil"
              className="ml-auto grid size-9 place-items-center rounded-full bg-primary-soft text-xs font-semibold text-primary"
            >
              {initials}
            </Link>
          </div>
        </header>

        <main id="contenido" className="pb-tabbar mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
          {children}
        </main>

        <nav aria-label="Secciones" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-xl lg:hidden">
          <ul className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
            {items.map(({ href, label, icon: NavIcon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.68rem] ${active ? "font-medium text-primary" : "text-muted"}`}
                  >
                    <NavIcon aria-hidden="true" weight={active ? "fill" : "regular"} className="size-6" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
