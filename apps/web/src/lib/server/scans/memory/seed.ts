import type { ScoredArea } from "@conforma/core";
import type { CatalogRuleId } from "./catalog";

const DAY = 24 * 60 * 60 * 1000;
const ALL_AREAS: ScoredArea[] = ["accessibility", "privacy", "ai", "security"];

export type SeedOutcome =
  | { kind: "done"; rules: CatalogRuleId[]; evaluated: ScoredArea[] }
  | { kind: "failed"; error: string };

export interface SeedScan {
  id: string;
  domain: string;
  sector: string;
  /** Antigüedad respecto al arranque del servidor. */
  ageMs: number;
  outcome: SeedOutcome;
}

/** Webs ficticias (dominio .ejemplo) para enseñar la app sin base de datos. */
export const SEED_SCANS: readonly SeedScan[] = [
  {
    id: "6a1f3c2e-8b4d-4f5a-9c7e-1d2b3a4c5e6f",
    domain: "panaderia-el-sol.ejemplo",
    sector: "Hostelería",
    ageMs: 2 * 60 * 60 * 1000,
    outcome: {
      kind: "done",
      evaluated: ALL_AREAS,
      rules: [
        "privacy.tracker-before-consent",
        "ai.chatbot-disclosure",
        "a11y.image-alt",
        "a11y.label",
        "a11y.color-contrast",
        "privacy.reject-button",
        "security.https-redirect",
        "security.headers",
        "a11y.statement-missing",
      ],
    },
  },
  {
    id: "0b7e2d4c-3f1a-4e8b-a6d9-5c2f8e1b4a7d",
    domain: "clinica-dental-norte.ejemplo",
    sector: "Salud",
    ageMs: 1 * DAY,
    outcome: {
      kind: "done",
      evaluated: ALL_AREAS,
      rules: [
        "a11y.color-contrast",
        "a11y.link-name",
        "privacy.reject-button",
        "privacy.policy-missing",
        "ai.chatbot-disclosure",
        "security.headers",
      ],
    },
  },
  {
    id: "9d4c6b2a-1e3f-4a5b-8c7d-2e9f0a1b3c4d",
    domain: "ceramica-artesana.ejemplo",
    sector: "Comercio online",
    ageMs: 3 * DAY,
    outcome: {
      kind: "done",
      evaluated: ALL_AREAS,
      rules: [
        "a11y.image-alt",
        "a11y.html-lang",
        "privacy.third-party-fonts",
        "ai.generated-images",
        "security.mixed-content",
      ],
    },
  },
  {
    id: "4e8a1c3b-7d2f-4b6e-9a5c-3f1d7e2b8c9a",
    domain: "asesoria-lopez.ejemplo",
    sector: "Servicios profesionales",
    ageMs: 5 * DAY,
    outcome: {
      kind: "done",
      evaluated: ALL_AREAS,
      rules: ["a11y.statement-missing", "privacy.third-party-fonts"],
    },
  },
  {
    id: "2c5f9e1d-4a7b-4c3e-8f6a-9b1d5e3c7a2f",
    domain: "hotel-mirador.ejemplo",
    sector: "Turismo",
    ageMs: 8 * DAY,
    outcome: {
      kind: "done",
      evaluated: ["accessibility", "privacy", "security"],
      rules: ["a11y.label", "a11y.link-name", "privacy.tracker-before-consent", "security.headers"],
    },
  },
  {
    id: "7f3b8d5e-2a6c-4d1f-b9e4-6a8c2d4f1e3b",
    domain: "academia-idiomas.ejemplo",
    sector: "Formación",
    ageMs: 12 * DAY,
    outcome: {
      kind: "failed",
      error: "El archivo robots.txt de esta web no permite que la analicemos. Respetamos esa decisión.",
    },
  },
];
