import { describe, expect, it } from "vitest";
import { avisoDoTamanho, GRELHAS, lerMedida, sugerirTamanho, tamanhoVizinho } from "./tamanhos";

describe("sugerir o tamanho do fato", () => {
  it("usa metade do peito, em números pares", () => {
    expect(sugerirTamanho({ peito: 100, cintura: 88, altura: 178 })).toMatchObject({ casaco: "50", calca: "50", comprimento: "normal" });
    expect(sugerirTamanho({ peito: 104, cintura: 92, altura: 178 })).toMatchObject({ casaco: "52", calca: "52" });
  });
  it("no meio de dois tamanhos escolhe o maior, porque apertar é mais fácil do que alargar", () => {
    expect(sugerirTamanho({ peito: 102, cintura: 90, altura: 178 })).toMatchObject({ casaco: "52", calca: "52" });
  });
  it("só com o peito dá o casaco e não inventa a calça", () => {
    expect(sugerirTamanho({ peito: 96, cintura: null, altura: null })).toMatchObject({ casaco: "48", calca: null, comprimento: null });
  });
  it("avisa quando casaco e calça ficam em tamanhos diferentes", () => {
    const s = sugerirTamanho({ peito: 100, cintura: 100, altura: 178 });
    expect(s).toMatchObject({ casaco: "50", calca: "56" });
    expect(s!.notas.join(" ")).toContain("tamanhos diferentes");
  });
  it("separa curto, normal e longo pela altura", () => {
    expect(sugerirTamanho({ peito: 100, cintura: null, altura: 166 })!.comprimento).toBe("curto");
    expect(sugerirTamanho({ peito: 100, cintura: null, altura: 188 })!.comprimento).toBe("longo");
  });
  it("fora da tabela não arrisca", () => {
    expect(sugerirTamanho({ peito: 60, cintura: null, altura: null })).toBeNull();
    expect(sugerirTamanho({ peito: 170, cintura: null, altura: null })).toBeNull();
    expect(sugerirTamanho({ peito: null, cintura: 88, altura: 178 })).toBeNull();
  });
});

describe("ler medidas escritas à mão", () => {
  it("aceita centímetros e metros", () => {
    expect(lerMedida("100", "peito")).toBe(100);
    expect(lerMedida(" 1,80 m", "altura")).toBe(180);
    expect(lerMedida("180cm", "altura")).toBe(180);
  });
  it("recusa o que não é uma medida possível", () => {
    expect(lerMedida("abc", "peito")).toBeNull();
    expect(lerMedida("12", "peito")).toBeNull();
    expect(lerMedida("", "altura")).toBeNull();
  });
});

describe("grelhas", () => {
  it("cada grelha tem tamanhos por ordem e sem repetidos", () => {
    for (const g of Object.values(GRELHAS)) expect(new Set(g.tamanhos).size).toBe(g.tamanhos.length);
  });
  it("encontra o tamanho mais perto quando o artigo não o tem", () => {
    expect(tamanhoVizinho("50", ["46", "48", "52"])).toBe("52");
    expect(tamanhoVizinho("50", ["50", "52"])).toBe("50");
    expect(tamanhoVizinho("50", ["Único"])).toBeNull();
  });
  it("um tamanho acima de todos os que há não passa por outro mais pequeno", () => {
    expect(tamanhoVizinho("62", ["46", "48", "58"])).toBeNull();
    expect(tamanhoVizinho("44", ["46", "48", "58"])).toBe("46");
  });
});

describe("o que se diz a quem guarda o tamanho", () => {
  const fatos = ["46", "48", "50", "52", "54", "56", "58"];
  it("só promete que aparece escolhido quando os fatos o têm", () => {
    expect(avisoDoTamanho("52", fatos)).toBe("Tamanho 52 guardado. Já aparece escolhido em cada fato.");
  });
  it("a quem é mais pequeno do que o menor, diz qual aparece no lugar dele", () => {
    expect(avisoDoTamanho("44", fatos)).toBe("Tamanho 44 guardado. Os fatos começam no 46, e é esse que aparece escolhido.");
  });
  it("a quem é maior do que o maior, diz até onde vão e o que fazer", () => {
    expect(avisoDoTamanho("60", fatos)).toBe("Tamanho 60 guardado. Os fatos daqui vão até ao 58: pergunta à loja pelo teu.");
  });
  it("sem fatos no catálogo, diz só que ficou guardado", () => {
    expect(avisoDoTamanho("52", [])).toBe("Tamanho 52 guardado.");
  });
});
