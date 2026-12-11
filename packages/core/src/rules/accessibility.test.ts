import { describe, expect, it } from "vitest";
import { accessibilityFindings, accessibilityStatementFinding, legalBasisFor, truncateSnippet, type AxeViolationLike } from "./accessibility";

const imageAlt: AxeViolationLike = {
  id: "image-alt",
  impact: "critical",
  tags: ["cat.text-alternatives", "wcag2a", "wcag111", "section508"],
  help: "Las imágenes deben tener texto alternativo",
  description: "Asegura que los elementos <img> tienen texto alternativo.",
  helpUrl: "https://dequeuniversity.com/rules/axe/4.10/image-alt?lang=es",
  nodes: [
    { target: ["#portada > img"], html: '<img src="/portada.jpg">', failureSummary: "Corrija lo siguiente:\n  El elemento no tiene atributo alt" },
    { target: [".galeria img"], html: '<img src="/g1.jpg">' },
  ],
};

const contrast: AxeViolationLike = {
  id: "color-contrast",
  impact: "serious",
  tags: ["wcag2aa", "wcag143"],
  help: "Los elementos deben tener suficiente contraste de color",
  description: "Asegura el contraste mínimo.",
  helpUrl: "https://dequeuniversity.com/rules/axe/4.10/color-contrast?lang=es",
  nodes: [{ target: ["footer a"], html: "<a>Aviso legal</a>" }],
};

const bestPracticeOnly: AxeViolationLike = {
  id: "region",
  impact: "moderate",
  tags: ["best-practice"],
  help: "Todo el contenido debe estar en regiones",
  description: "",
  helpUrl: "",
  nodes: [{ target: ["div"], html: "<div></div>" }],
};

describe("accessibilityFindings", () => {
  it("agrupa por regla entre páginas y cuenta elementos y páginas", () => {
    const findings = accessibilityFindings([
      { url: "https://x.es/", violations: [imageAlt, contrast] },
      { url: "https://x.es/contacto", violations: [imageAlt] },
    ]);
    expect(findings).toHaveLength(2);
    const alt = findings.find((f) => f.ruleId === "a11y.image-alt");
    expect(alt?.severity).toBe("critical");
    expect(alt?.description).toContain("Afecta a 4 elementos en 2 páginas.");
    expect(alt?.selector).toBe("#portada > img");
    expect(alt?.snippet).toBe('<img src="/portada.jpg">');
    expect(alt?.legalBasis).toBe("WCAG 2.1 · 1.1.1 (A) · Ley 11/2023 y UNE-EN 301 549");
    expect(alt?.fix).toContain("El elemento no tiene atributo alt");
  });

  it("mapea serious a alta e ignora reglas que no son WCAG A/AA", () => {
    const findings = accessibilityFindings([{ url: "https://x.es/", violations: [contrast, bestPracticeOnly] }]);
    expect(findings.map((f) => [f.ruleId, f.severity])).toEqual([["a11y.color-contrast", "high"]]);
    expect(findings[0]?.description).toContain("1 elemento en 1 página");
  });
});

describe("legalBasisFor", () => {
  it("lista varios criterios con su nivel", () => {
    expect(legalBasisFor(["wcag2aa", "wcag143", "wcag1411"])).toBe("WCAG 2.1 · 1.4.3, 1.4.11 (AA) · Ley 11/2023 y UNE-EN 301 549");
  });
});

describe("truncateSnippet", () => {
  it("compacta espacios y recorta", () => {
    expect(truncateSnippet("<div>\n   hola   </div>")).toBe("<div> hola </div>");
    expect(truncateSnippet("x".repeat(400))).toHaveLength(300);
  });
});

describe("accessibilityStatementFinding", () => {
  it("no genera hallazgo si hay enlace a la declaración", () => {
    expect(accessibilityStatementFinding([{ href: "/declaracion-accesibilidad", text: "Accesibilidad" }])).toBeNull();
    expect(accessibilityStatementFinding([{ href: "/accessibility", text: "Accessibility statement" }])).toBeNull();
  });
  it("genera hallazgo alto si falta", () => {
    expect(accessibilityStatementFinding([{ href: "/aviso-legal", text: "Aviso legal" }])?.severity).toBe("high");
  });
});
