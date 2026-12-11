export interface Plan {
  id: "audit" | "fix" | "monitor";
  name: string;
  price: string;
  cadence: string;
  description: string;
  features: readonly string[];
  highlighted: boolean;
}

export const PLANS: readonly Plan[] = [
  {
    id: "audit",
    name: "Auditoría",
    price: "149 €",
    cadence: "pago único · sin IVA",
    description: "El informe completo de tu web, con prioridades y base legal.",
    features: [
      "Todos los hallazgos, no solo los 5 más graves",
      "Base legal y cómo corregir cada fallo",
      "Revisión manual de las páginas clave",
      "Informe en PDF para tu equipo o tu agencia",
    ],
    highlighted: false,
  },
  {
    id: "fix",
    name: "Corrección",
    price: "desde 490 €",
    cadence: "por proyecto · sin IVA",
    description: "Corregimos el código de tu web, sin overlays ni parches.",
    features: [
      "Corrección de accesibilidad en hasta 15 páginas",
      "Declaración de accesibilidad redactada",
      "Avisos de IA y textos legales revisados",
      "Banner de cookies configurado correctamente",
    ],
    highlighted: true,
  },
  {
    id: "monitor",
    name: "Vigilancia mensual",
    price: "29 €",
    cadence: "al mes · sin IVA",
    description: "Reescaneo periódico y aviso cuando algo se rompe.",
    features: [
      "Escaneo mensual automático",
      "Alertas por email ante nuevos fallos",
      "Histórico para presentar ante una inspección",
      "Cancelación cuando quieras",
    ],
    highlighted: false,
  },
];
