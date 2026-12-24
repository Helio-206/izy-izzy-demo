import { describe, expect, it } from "vitest";
import { cenarioDe, contraste, letraSobre } from "./cor";

describe("cores do cenário", () => {
  it("mede o contraste como manda a norma", () => {
    expect(contraste("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contraste("#131f37", "#ffffff")).toBeGreaterThan(15);
  });
  it("escolhe letra clara ou escura, sempre legível", () => {
    for (const cor of ["#33477a", "#8a3a48", "#d6cfc3", "#6c7a55", "#a9c6e2", "#d9a9a2", "#3b3d44", "#d8be96", "#7c5a45"]) {
      const letra = letraSobre(cor);
      expect(contraste(cor, letra === "clara" ? "#ffffff" : "#131f37"), cor).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("tira o cenário do tecido, no mesmo tom e legível", () => {
    for (const tecido of ["#1f2f57", "#6b2331", "#ece7dd", "#4a5638", "#1b1c20", "#8fb4d9", "#c98f88", "#2456c4", "#ffffff", "#000000", "#7a7f88"]) {
      const c = cenarioDe(tecido);
      expect(c).toMatch(/^#[0-9a-f]{6}$/);
      expect(contraste(c, letraSobre(c) === "clara" ? "#ffffff" : "#131f37"), tecido).toBeGreaterThanOrEqual(4.5);
    }
  });
});
