import type { ZodMiniType } from "zod/mini";

type Memoria = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type Armazem<T> = {
  obter: () => T;
  obterServidor: () => T;
  /** Devolve false quando não ficou gravado: o telemóvel não deixou (sem espaço, modo privado) ou o valor não respeita o esquema. */
  definir: (novo: T | ((anterior: T) => T)) => boolean;
  subscrever: (ouvinte: () => void) => () => void;
  sincronizar: () => void;
};

/** Pequeno estado global guardado no telemóvel, validado sempre que é lido. */
export function criarArmazem<T>({ chave, esquema, inicial, memoria }: { chave: string; esquema: ZodMiniType<T>; inicial: T; memoria: () => Memoria }): Armazem<T> {
  const ouvintes = new Set<() => void>();
  let valor: T | undefined;

  const ler = (): T => {
    try {
      const lido = esquema.safeParse(JSON.parse(memoria().getItem(chave) ?? "null"));
      return lido.success ? lido.data : inicial;
    } catch {
      return inicial;
    }
  };
  const obter = () => (valor ??= ler());
  const avisar = () => ouvintes.forEach((o) => o());

  return {
    obter,
    obterServidor: () => inicial,
    definir(novo) {
      const seguinte = typeof novo === "function" ? (novo as (anterior: T) => T)(obter()) : novo;
      // Gravar um valor inválido era perder tudo na próxima leitura.
      if (!esquema.safeParse(seguinte).success) return false;
      valor = seguinte;
      let gravou = true;
      try {
        memoria().setItem(chave, JSON.stringify(valor));
      } catch {
        gravou = false;
      }
      avisar();
      return gravou;
    },
    subscrever(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    sincronizar() {
      valor = ler();
      avisar();
    },
  };
}
