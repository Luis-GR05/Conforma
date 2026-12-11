"use client";

import { ListIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

interface NavItem {
  href: string;
  label: string;
}

export function MobileNav({ items }: { items: readonly NavItem[] }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const Icon = open ? XIcon : ListIcon;

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex size-10 items-center justify-center rounded-full text-ink hover:bg-surface-muted"
      >
        <span className="sr-only">Menú</span>
        <Icon aria-hidden="true" className="size-5" weight="bold" />
      </button>
      <nav
        id={panelId}
        aria-label="Principal (móvil)"
        hidden={!open}
        className="absolute inset-x-0 top-16 border-b border-border bg-surface shadow-lift"
      >
        <ul className="container-page flex flex-col py-2">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-2 py-3 font-medium text-ink hover:bg-surface-muted"
              >
                {item.label}
              </Link>
            </li>
          ))}
          <li className="grid gap-2 py-2">
            <Link href="/descargar" onClick={() => setOpen(false)} className="btn btn-primary w-full">
              Descargar la app
            </Link>
            <Link href="/entrar" onClick={() => setOpen(false)} className="btn btn-secondary w-full">
              Entrar
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
