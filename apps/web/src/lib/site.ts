export const site = {
  name: "Conforma",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Carpeta de descargas de las apps nativas; por defecto, la última versión publicada en GitHub. */
  downloads: (process.env.NEXT_PUBLIC_DOWNLOADS_URL || "https://github.com/Luis-GR05/Conforma/releases/latest/download").replace(/\/+$/, ""),
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contacto@conforma.example",
  legal: {
    holder: process.env.NEXT_PUBLIC_LEGAL_HOLDER ?? "[Titular pendiente]",
    taxId: process.env.NEXT_PUBLIC_LEGAL_TAX_ID ?? "[NIF pendiente]",
    address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS ?? "[Domicilio pendiente]",
  },
  disclaimer: "Conforma es una herramienta de registro de jornada. No constituye asesoramiento laboral ni jurídico.",
} as const;
