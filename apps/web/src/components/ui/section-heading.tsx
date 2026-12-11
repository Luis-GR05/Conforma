import type { ReactNode } from "react";
import { Reveal } from "./reveal";

interface SectionHeadingProps {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "left";
}

/** Título en serif y una línea de apoyo. Mismo patrón en todas las secciones. */
export function SectionHeading({ id, title, description, align = "center" }: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <Reveal className={centered ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      <h2 id={id} className="text-[2.5rem] text-ink sm:text-5xl md:text-[3.5rem]">
        {title}
      </h2>
      {description ? <p className="mt-4 text-lg text-muted">{description}</p> : null}
    </Reveal>
  );
}
