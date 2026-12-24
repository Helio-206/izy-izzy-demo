/** Uma loja pode publicar só a hora a que fecha. Nesse caso "abre" fica null e o site não afirma que está aberta. */
export type Turno = { dias: number[]; abre: string | null; fecha: string };
/** aberta: null quando a loja só publicou a hora de fecho. provavel: mesmo assim, a esta hora costuma haver alguém. */
export type EstadoLoja = { aberta: boolean | null; provavel: boolean; texto: string };

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const POR_EXTENSO = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const AO_DIA = ["ao domingo", "à segunda", "à terça", "à quarta", "à quinta", "à sexta", "ao sábado"];
const minutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));

const HORA = 60 * 60 * 1000;
/** Luanda está em UTC+1 todo o ano. O relógio da loja, seja qual for o fuso do telemóvel. */
const emLuanda = (agora: Date) => new Date(agora.getTime() + HORA);

/** Feriados nacionais de data fixa: Lei 10/11, com a redacção da Lei 11/18. */
const FERIADOS: Record<string, string> = {
  "01-01": "Ano Novo", "02-04": "Início da Luta Armada", "03-08": "Dia da Mulher", "03-23": "Libertação da África Austral", "04-04": "Paz e Reconciliação",
  "05-01": "Dia do Trabalhador", "09-17": "Dia do Herói Nacional", "11-02": "Finados", "11-11": "Independência", "12-25": "Natal",
};

/** Domingo de Páscoa no calendário gregoriano (algoritmo de Meeus, Jones e Butcher). */
function pascoa(ano: number): number {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(ano, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** O nome do feriado nacional nesse dia, em Luanda, ou null. */
export function feriado(agora: Date): string | null {
  const luanda = emLuanda(agora);
  const fixo = FERIADOS[luanda.toISOString().slice(5, 10)];
  if (fixo) return fixo;
  const dias = Math.round((Date.UTC(luanda.getUTCFullYear(), luanda.getUTCMonth(), luanda.getUTCDate()) - pascoa(luanda.getUTCFullYear())) / (24 * HORA));
  return dias === -47 ? "Carnaval" : dias === -2 ? "Sexta-feira Santa" : null;
}

const DIA = 24 * 60;
/** A partir de que horas se pode contar com uma loja que só diz a que horas fecha. */
const MANHA = 9 * 60;
type Periodo = { abre: number | null; fecha: number; escrito: Turno };
/** Os turnos de um dia, por ordem. Fechar às 00:00 ou às 02:00 é fechar já no dia seguinte. */
function periodos(horario: Turno[], dia: number): Periodo[] {
  return horario
    .filter((t) => t.dias.includes(dia))
    .map((t) => {
      const abre = t.abre === null ? null : minutos(t.abre);
      const fecha = minutos(t.fecha);
      return { abre, fecha: fecha <= (abre ?? 0) ? fecha + DIA : fecha, escrito: t };
    })
    .sort((a, b) => a.fecha - b.fecha);
}

export function estadoLoja(horario: Turno[], agora: Date): EstadoLoja {
  const luanda = emLuanda(agora);
  const dia = luanda.getUTCDay();
  const minuto = luanda.getUTCHours() * 60 + luanda.getUTCMinutes();
  const deHoje = periodos(horario, dia);
  // O turno de ontem que ainda dura vem antes dos de hoje.
  const deOntem = periodos(horario, (dia + 6) % 7).map((p) => ({ ...p, abre: p.abre === null ? null : p.abre - DIA, fecha: p.fecha - DIA })).filter((p) => p.abre !== null && p.fecha > 0);
  const actual = [...deOntem, ...deHoje].find((p) => minuto < p.fecha);

  if (actual) {
    const { abre, fecha, escrito } = actual;
    // Nos feriados a loja não disse o que faz: o site não promete nada.
    if (feriado(agora)) return { aberta: null, provavel: false, texto: "Hoje é feriado, liga antes de ir" };
    if (abre !== null && minuto < abre) return { aberta: false, provavel: false, texto: deHoje.indexOf(actual) > 0 ? `Fechada agora, reabre às ${escrito.abre}` : `Abre hoje às ${escrito.abre}` };
    const falta = fecha - minuto;
    const aberta = abre === null ? null : true;
    const provavel = aberta ?? minuto >= MANHA;
    if (falta <= 30) return { aberta, provavel, texto: `Fecha daqui a ${falta} ${falta === 1 ? "minuto" : "minutos"}` };
    return { aberta, provavel, texto: aberta ? `Aberta agora, até às ${escrito.fecha}` : `Hoje até às ${escrito.fecha}` };
  }

  const antes = deHoje.length ? "Já fechou." : `Sem horário ${AO_DIA[dia]}.`;
  for (let passo = 1; passo <= 7; passo++) {
    const seguinte = (dia + passo) % 7;
    const abertura = periodos(horario, seguinte)[0]?.escrito;
    if (!abertura) continue;
    const quando = passo === 1 ? "Amanhã" : POR_EXTENSO[seguinte]!;
    if (feriado(new Date(agora.getTime() + passo * 24 * HORA))) return { aberta: false, provavel: false, texto: `${antes} ${quando} é feriado, liga antes de ir` };
    return { aberta: false, provavel: false, texto: `${antes} ${quando} ${abertura.abre ? `abre às ${abertura.abre}` : `até às ${abertura.fecha}`}` };
  }
  return { aberta: false, provavel: false, texto: "Horário por confirmar" };
}

/** Horário por extenso, de segunda a domingo. Só diz "fechado" nos dias em que a loja disse que não abre. */
export function resumoHorario(horario: Turno[], encerra: number[] = []): { dias: string; horas: string }[] {
  const linhas: { inicio: number; fim: number; dias: number; horas: string }[] = [];
  for (const dia of [1, 2, 3, 4, 5, 6, 0]) {
    const doDia = periodos(horario, dia).map(({ escrito: t }) => (t.abre ? `${t.abre} às ${t.fecha}` : `até às ${t.fecha}`)).join(" e ");
    const horas = doDia || (encerra.includes(dia) ? "fechado" : "não publicado");
    const ultima = linhas.at(-1);
    if (ultima?.horas === horas) { ultima.fim = dia; ultima.dias++; }
    else linhas.push({ inicio: dia, fim: dia, dias: 1, horas });
  }
  return linhas.map(({ inicio, fim, dias, horas }) => ({ dias: dias === 7 ? "Todos os dias" : dias === 1 ? DIAS[inicio]! : `${DIAS[inicio]} ${dias === 2 ? "e" : "a"} ${DIAS[fim]!.toLowerCase()}`, horas }));
}
