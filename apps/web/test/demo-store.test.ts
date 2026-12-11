import { beforeEach, describe, expect, it } from "vitest";
import { clockIn, resetDemo, snapshot } from "@/lib/server/demo/store";

describe("demo de fichaje", () => {
  beforeEach(() => resetDemo());

  it("empieza fuera de jornada y solo permite fichar la entrada", () => {
    const s = snapshot();
    expect(s.you.status).toBe("off");
    expect(s.allowed).toEqual(["entrada"]);
  });

  it("sigue el ciclo entrada, desplazamiento, llegada y salida", () => {
    expect(clockIn("entrada")).toMatchObject({ ok: true });
    expect(snapshot().you.status).toBe("working");
    clockIn("desplazamiento");
    expect(snapshot().you.status).toBe("travel");
    expect(snapshot().trips.some((t) => t.employee === "Tú (demo)" && t.end === null)).toBe(true);
    clockIn("llegada");
    clockIn("salida");
    const s = snapshot();
    expect(s.you.status).toBe("off");
    expect(s.you.segments.every((seg) => seg.end !== null)).toBe(true);
  });

  it("rechaza acciones que no tocan en el estado actual", () => {
    expect(clockIn("pausa")).toMatchObject({ ok: false });
    clockIn("entrada");
    expect(clockIn("entrada")).toMatchObject({ ok: false });
  });

  it("avisa de quien no ha fichado", () => {
    expect(snapshot().alerts.some((a) => a.tone === "critical")).toBe(true);
  });
});
