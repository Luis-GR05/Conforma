"use client";

import { motion, useReducedMotion } from "motion/react";
import { CountUp } from "./count-up";

interface ScoreRingProps {
  score: number;
  size?: number;
  stroke?: number;
  delay?: number;
  label?: string;
}

function ringColor(score: number): string {
  if (score < 50) return "var(--critical)";
  if (score < 75) return "var(--medium)";
  return "var(--check)";
}

/** Anillo de puntuación de 0 a 100 que se dibuja al entrar en pantalla. */
export function ScoreRing({ score, size = 120, stroke = 8, delay = 0.2, label = "sobre 100" }: ScoreRingProps) {
  const reduce = useReducedMotion();
  const radius = (size - stroke) / 2;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg aria-hidden="true" width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-muted)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor(score)}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: reduce ? score / 100 : 0 }}
          whileInView={{ pathLength: score / 100 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: reduce ? 0 : 1.4, delay, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-display leading-none text-ink" style={{ fontSize: size * 0.34 }}>
          <CountUp to={score} delay={delay} />
        </span>
        <span className="mt-1 text-[0.7rem] text-muted">{label}</span>
      </div>
    </div>
  );
}
