import { describe, expect, it } from "vitest";
import { estadoLoja, feriado, resumoHorario, type Turno } from "./horario";

const TODOS = [0, 1, 2, 3, 4, 5, 6];
/** A marca publica só a hora de fecho. */
const mercado: Turno[] = [{ dias: TODOS, abre: null, fecha: "21:00" }];
const sede: Turno[] = [{ dias: [1, 2, 3, 4, 5], abre: null, fecha: "18:00" }, { dias: [6], abre: null, fecha: "15:30" }];
const comAbertura: Turno[] = [{ dias: [1, 2, 3, 4, 5], abre: "08:00", fecha: "18:00" }];
/** Hora de Luanda, que está uma hora à frente de Greenwich. */
const luanda = (texto: string) => new Date(`${texto}:00+01:00`);

describe("quando só se sabe a hora de fecho", () => {
  it("não afirma que está aberta: diz até que horas", () => {
    expect(estadoLoja(mercado, luanda("2026-12-22T10:00"))).toEqual({ aberta: null, provavel: true, texto: "Hoje até às 21:00" });
  });
  it("depois de fechar diz que fechou e até que horas é amanhã", () => {
    expect(estadoLoja(mercado, luanda("2026-12-22T21:10"))).toMatchObject({ aberta: false, texto: "Já fechou. Amanhã até às 21:00" });
  });
  it("ao sábado a sede fecha mais cedo e ao domingo não há horário publicado", () => {
    expect(estadoLoja(sede, luanda("2026-12-19T12:00")).texto).toBe("Hoje até às 15:30");
    expect(estadoLoja(sede, luanda("2026-12-19T16:00")).texto).toBe("Já fechou. Segunda-feira até às 18:00");
    expect(estadoLoja(sede, luanda("2026-12-20T12:00"))).toMatchObject({ aberta: false, texto: "Sem horário ao domingo. Amanhã até às 18:00" });
  });
});

describe("quando se sabem as duas horas", () => {
  it("diz se está aberta", () => {
    expect(estadoLoja(comAbertura, luanda("2026-12-22T10:00"))).toMatchObject({ aberta: true, texto: "Aberta agora, até às 18:00" });
    expect(estadoLoja(comAbertura, luanda("2026-12-22T07:00"))).toMatchObject({ aberta: false, texto: "Abre hoje às 08:00" });
    expect(estadoLoja(comAbertura, luanda("2026-12-22T19:00"))).toMatchObject({ aberta: false, texto: "Já fechou. Amanhã abre às 08:00" });
  });
  it("avisa na última meia hora", () => {
    expect(estadoLoja(comAbertura, luanda("2026-12-22T17:45")).texto).toBe("Fecha daqui a 15 minutos");
    expect(estadoLoja(mercado, luanda("2026-12-22T20:59")).texto).toBe("Fecha daqui a 1 minuto");
  });
});

describe("quando o dia tem mais do que um turno, ou passa da meia-noite", () => {
  const almoco: Turno[] = [{ dias: TODOS, abre: "14:00", fecha: "18:00" }, { dias: TODOS, abre: "08:00", fecha: "12:00" }];
  it("fecha à hora de almoço e volta a abrir", () => {
    expect(estadoLoja(almoco, luanda("2026-12-22T10:00"))).toMatchObject({ aberta: true, texto: "Aberta agora, até às 12:00" });
    expect(estadoLoja(almoco, luanda("2026-12-22T13:00"))).toMatchObject({ aberta: false, texto: "Fechada agora, reabre às 14:00" });
    expect(estadoLoja(almoco, luanda("2026-12-22T15:00"))).toMatchObject({ aberta: true, texto: "Aberta agora, até às 18:00" });
    expect(estadoLoja(almoco, luanda("2026-12-22T19:00")).texto).toBe("Já fechou. Amanhã abre às 08:00");
    expect(resumoHorario(almoco)).toEqual([{ dias: "Todos os dias", horas: "08:00 às 12:00 e 14:00 às 18:00" }]);
  });
  it("00:00 é o fim do dia, não o princípio", () => {
    expect(estadoLoja([{ dias: TODOS, abre: "09:00", fecha: "00:00" }], luanda("2026-12-22T23:00"))).toMatchObject({ aberta: true, texto: "Aberta agora, até às 00:00" });
    expect(estadoLoja([{ dias: TODOS, abre: null, fecha: "00:00" }], luanda("2026-12-22T15:00")).texto).toBe("Hoje até às 00:00");
  });
  it("quem fecha às duas da manhã ainda está aberto à uma", () => {
    const noite: Turno[] = [{ dias: [2], abre: "18:00", fecha: "02:00" }];
    expect(estadoLoja(noite, luanda("2026-12-23T01:00"))).toMatchObject({ aberta: true, texto: "Aberta agora, até às 02:00" });
    expect(estadoLoja(noite, luanda("2026-12-23T03:00"))).toMatchObject({ aberta: false, texto: "Sem horário à quarta. Terça-feira abre às 18:00" });
  });
  it("de madrugada, sem hora de abertura, não dá a loja por aberta", () => {
    expect(estadoLoja(mercado, luanda("2026-12-22T02:00"))).toEqual({ aberta: null, provavel: false, texto: "Hoje até às 21:00" });
  });
});

describe("feriados", () => {
  it("conhece os nacionais, fixos e móveis", () => {
    expect(feriado(luanda("2026-12-25T10:00"))).toBe("Natal");
    expect(feriado(luanda("2027-02-09T10:00"))).toBe("Carnaval");
    expect(feriado(luanda("2027-03-26T10:00"))).toBe("Sexta-feira Santa");
    expect(feriado(luanda("2026-12-22T10:00"))).toBeNull();
  });
  it("nesses dias não promete nada", () => {
    expect(estadoLoja(mercado, luanda("2026-12-25T10:00"))).toEqual({ aberta: null, provavel: false, texto: "Hoje é feriado, liga antes de ir" });
    expect(estadoLoja(mercado, luanda("2026-12-24T21:30")).texto).toBe("Já fechou. Amanhã é feriado, liga antes de ir");
  });
});

describe("horário por extenso", () => {
  it("junta os dias iguais", () => {
    expect(resumoHorario(mercado)).toEqual([{ dias: "Todos os dias", horas: "até às 21:00" }]);
    expect(resumoHorario(sede)).toEqual([{ dias: "Segunda a sexta", horas: "até às 18:00" }, { dias: "Sábado", horas: "até às 15:30" }, { dias: "Domingo", horas: "não publicado" }]);
  });
  it("só diz fechado quando a loja o disse", () => {
    expect(resumoHorario(comAbertura, [0, 6])).toEqual([{ dias: "Segunda a sexta", horas: "08:00 às 18:00" }, { dias: "Sábado e domingo", horas: "fechado" }]);
  });
});
