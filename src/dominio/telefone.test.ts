import { describe, expect, test } from "vitest";
import { lerTelefone } from "./telefone";

describe("lerTelefone", () => {
  test("aceita o número escrito ou colado de qualquer maneira", () => {
    for (const escrito of ["939129152", "939 129 152", "+244 939 129 152", "00244939129152", "244939129152", "939-129-152", " (+244) 939.129.152 "]) {
      expect(lerTelefone(escrito)).toBe("939 129 152");
    }
  });
  test("com um algarismo a menos ou a mais não adivinha", () => {
    for (const mau of ["", "93912915", "939 129 1522", "222 123 456", "939 129 15a"]) expect(lerTelefone(mau)).toBeNull();
  });
});
