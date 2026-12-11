export const CTA_LABEL = "Analizar mi web gratis";

export const site = {
  name: "Conforma",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contacto@conforma.example",
  legal: {
    holder: process.env.NEXT_PUBLIC_LEGAL_HOLDER ?? "[Titular pendiente]",
    taxId: process.env.NEXT_PUBLIC_LEGAL_TAX_ID ?? "[NIF pendiente]",
    address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS ?? "[Domicilio pendiente]",
  },
  disclaimer: "Revisión técnica automatizada. No constituye asesoramiento jurídico.",
} as const;
