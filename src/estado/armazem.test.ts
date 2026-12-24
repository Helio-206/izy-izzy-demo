import { describe, expect, test, vi } from "vitest";
import * as z from "zod/mini";
import { criarArmazem } from "./armazem";

const esquema = z.object({ n: z.number() });
const inicial = { n: 0 };
function memoria(dados: Record<string, string> = {}, falha = false) {
  return { dados, getItem: (k: string) => dados[k] ?? null, removeItem: (k: string) => { delete dados[k]; }, setItem: (k: string, v: string) => { if (falha) throw new DOMException("cheio", "QuotaExceededError"); dados[k] = v; } };
}

describe("criarArmazem", () => {
  test("guarda e volta a ler depois de recarregar a página", () => {
    const m = memoria();
    criarArmazem({ chave: "a", esquema, inicial, memoria: () => m }).definir({ n: 4 });
    expect(criarArmazem({ chave: "a", esquema, inicial, memoria: () => m }).obter()).toEqual({ n: 4 });
  });
  test("dados estragados voltam ao início em vez de rebentar", () => {
    expect(criarArmazem({ chave: "a", esquema, inicial, memoria: () => memoria({ a: "{estragado" }) }).obter()).toEqual(inicial);
    expect(criarArmazem({ chave: "a", esquema, inicial, memoria: () => memoria({ a: '{"n":"x"}' }) }).obter()).toEqual(inicial);
  });
  test("avisa quem está a ouvir e pára quando deixa de ouvir", () => {
    const a = criarArmazem({ chave: "a", esquema, inicial, memoria: () => memoria() }); const ouvinte = vi.fn();
    const parar = a.subscrever(ouvinte);
    a.definir({ n: 1 }); parar(); a.definir({ n: 2 });
    expect(ouvinte).toHaveBeenCalledTimes(1);
  });
  test("aceita uma função com o valor anterior", () => {
    const a = criarArmazem({ chave: "a", esquema, inicial, memoria: () => memoria() });
    a.definir({ n: 1 }); a.definir((v) => ({ n: v.n + 1 }));
    expect(a.obter()).toEqual({ n: 2 });
  });
  test("sem espaço no telemóvel, diz que não gravou mas mantém o valor na página", () => {
    const a = criarArmazem({ chave: "a", esquema, inicial, memoria: () => memoria({}, true) });
    expect(a.definir({ n: 9 })).toBe(false);
    expect(a.obter()).toEqual({ n: 9 });
  });
  test("um valor que a leitura seguinte deitaria fora não se grava nem apaga o que lá estava", () => {
    const m = memoria(); const a = criarArmazem({ chave: "a", esquema, inicial, memoria: () => m });
    a.definir({ n: 3 });
    expect(a.definir({ n: "três" } as never)).toBe(false);
    expect(a.obter()).toEqual({ n: 3 });
    expect(m.dados.a).toBe('{"n":3}');
  });
  test("no servidor devolve sempre o valor inicial", () => {
    const a = criarArmazem({ chave: "a", esquema, inicial, memoria: () => memoria({ a: '{"n":7}' }) });
    expect(a.obterServidor()).toEqual(inicial);
  });
  test("a mesma leitura devolve o mesmo objecto, para o React não entrar em ciclo", () => {
    const a = criarArmazem({ chave: "a", esquema, inicial, memoria: () => memoria({ a: '{"n":7}' }) });
    expect(a.obter()).toBe(a.obter());
  });
  test("ouve alterações feitas noutro separador", () => {
    const m = memoria(); const a = criarArmazem({ chave: "a", esquema, inicial, memoria: () => m }); const ouvinte = vi.fn();
    a.subscrever(ouvinte); a.obter();
    m.dados.a = '{"n":5}'; a.sincronizar();
    expect(a.obter()).toEqual({ n: 5 }); expect(ouvinte).toHaveBeenCalledTimes(1);
  });
});
