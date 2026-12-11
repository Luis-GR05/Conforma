import { describe, expect, it } from "vitest";
import { scoreArea, scoreScan, sortBySeverity } from "./scoring";

describe("scoreArea", () => {
  it("vale 100 sin hallazgos y nunca baja de 0", () => {
    expect(scoreArea([])).toBe(100);
    expect(scoreArea(Array.from({ length: 5 }, () => ({ severity: "critical" as const })))).toBe(0);
  });

  it("resta por gravedad", () => {
    expect(scoreArea([{ severity: "critical" }, { severity: "high" }, { severity: "medium" }, { severity: "low" }])).toBe(47);
  });
});

describe("scoreScan", () => {
  it("con una sola área evaluada, la global coincide con esa área", () => {
    const result = scoreScan([{ area: "accessibility", severity: "high" }], ["accessibility"]);
    expect(result).toEqual({ score: 85, byArea: { accessibility: 85 } });
  });

  it("pondera y renormaliza solo las áreas evaluadas", () => {
    const result = scoreScan(
      [
        { area: "accessibility", severity: "critical" },
        { area: "privacy", severity: "high" },
      ],
      ["accessibility", "privacy", "security"],
    );
    // (70*0.35 + 85*0.30 + 100*0.15) / 0.80 = 81.25
    expect(result).toEqual({ score: 81, byArea: { accessibility: 70, privacy: 85, security: 100 } });
  });

  it("ignora hallazgos de áreas no evaluadas", () => {
    expect(scoreScan([{ area: "ai", severity: "critical" }], ["accessibility"]).score).toBe(100);
  });
});

describe("sortBySeverity", () => {
  it("ordena de crítica a baja sin mutar la entrada", () => {
    const input = [{ severity: "low" as const }, { severity: "critical" as const }, { severity: "medium" as const }];
    expect(sortBySeverity(input).map((f) => f.severity)).toEqual(["critical", "medium", "low"]);
    expect(input[0]?.severity).toBe("low");
  });
});
