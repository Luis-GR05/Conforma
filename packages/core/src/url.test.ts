import { describe, expect, it } from "vitest";
import { normalizeDomain, normalizeUrlInput, scanUrlSchema } from "./url";

describe("normalizeUrlInput", () => {
  it("añade https cuando falta el esquema", () => {
    expect(normalizeUrlInput("tuempresa.es")?.toString()).toBe("https://tuempresa.es/");
  });

  it("acepta http y elimina el fragmento", () => {
    expect(normalizeUrlInput("http://tuempresa.es/a#b")?.toString()).toBe("http://tuempresa.es/a");
  });

  it.each([
    "",
    "   ",
    "ftp://tuempresa.es",
    "javascript:alert(1)",
    "https://user:pass@tuempresa.es",
    "localhost",
    "no es una url",
  ])("rechaza %j", (input) => {
    expect(normalizeUrlInput(input)).toBeNull();
  });
});

describe("scanUrlSchema", () => {
  it("devuelve un mensaje en español si la URL no es válida", () => {
    const result = scanUrlSchema.safeParse("ftp://x.es");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/dirección web válida/);
  });
});

describe("normalizeDomain", () => {
  it("quita www y pasa a minúsculas", () => {
    expect(normalizeDomain(new URL("https://WWW.TuEmpresa.es/"))).toBe("tuempresa.es");
  });
});
