"use client";

import type { PointerEvent, ReactNode } from "react";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
}

/** Tarjeta cuyo borde y fondo se iluminan bajo el puntero. */
export function SpotlightCard({ children, className = "" }: SpotlightCardProps) {
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }

  return (
    <div onPointerMove={onPointerMove} className={`spotlight card ${className}`}>
      {children}
    </div>
  );
}
