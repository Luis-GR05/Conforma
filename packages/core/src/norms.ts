export interface Norm {
  id: "eaa" | "ai-act" | "gdpr" | "verifactu";
  name: string;
  reference: string;
  requirement: string;
  keyDate: string;
  keyDateIso: string;
  appliesTo: string;
  penalty: string;
}

/** Datos revisados a 21/10/2026. Revisar ante cualquier cambio normativo o aplazamiento. */
export const NORMS: readonly Norm[] = [
  {
    id: "eaa",
    name: "Accesibilidad digital",
    reference: "Directiva (UE) 2019/882 (EAA) · Ley 11/2023",
    requirement:
      "Webs, tiendas online y apps usables por personas con discapacidad (WCAG 2.1 AA) y declaración de accesibilidad publicada.",
    keyDate: "En vigor desde el 28 de junio de 2025",
    keyDateIso: "2025-06-28",
    appliesTo:
      "Empresas que venden o prestan servicios a consumidores por internet, salvo microempresas (menos de 10 empleados y hasta 2 M€ de facturación).",
    penalty: "Sanciones de hasta 1.000.000 €.",
  },
  {
    id: "ai-act",
    name: "Transparencia de la IA",
    reference: "Reglamento (UE) 2024/1689 (AI Act), art. 50",
    requirement:
      "Avisar de forma clara de que el usuario está hablando con una IA y etiquetar el contenido generado artificialmente.",
    keyDate: "Aplicable desde el 2 de agosto de 2026",
    keyDateIso: "2026-08-02",
    appliesTo: "Cualquier empresa que use chatbots, asistentes virtuales o contenido generado con IA de cara al público.",
    penalty: "Multas de hasta 15 M€ o el 3 % de la facturación mundial.",
  },
  {
    id: "gdpr",
    name: "Privacidad y cookies",
    reference: "RGPD · LOPDGDD · LSSI-CE, art. 22.2",
    requirement:
      "Aviso legal, política de privacidad y consentimiento previo antes de instalar cookies o trackers no técnicos.",
    keyDate: "Vigente",
    keyDateIso: "2018-05-25",
    appliesTo: "Toda web comercial que trate datos personales o use cookies de análisis o publicidad.",
    penalty: "Sanciones de la AEPD; el RGPD prevé hasta 20 M€ o el 4 % de la facturación.",
  },
  {
    id: "verifactu",
    name: "Facturación verificable",
    reference: "Ley 11/2021 antifraude · RD 1007/2023 (Verifactu)",
    requirement:
      "Software de facturación que genere registros inalterables y trazables, con código QR, o que los remita a la AEAT.",
    keyDate: "1 de enero de 2027 (sociedades) · 1 de julio de 2027 (resto)",
    keyDateIso: "2027-01-01",
    appliesTo: "Empresas y autónomos que facturan con un programa informático, incluidos TPV y desarrollos a medida.",
    penalty: "Hasta 50.000 € por ejercicio por usar software no conforme.",
  },
];
