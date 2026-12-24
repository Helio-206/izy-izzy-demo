"use client";

import { useLayoutEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Icone } from "../Icone";

type Props = { titulo: string; aoFechar: () => void; aoGuardar: () => void; guardar?: string; /** Há alterações por guardar: pergunta antes de fechar. */ mexido: boolean; aDescartar: boolean; setADescartar: (v: boolean) => void; aoRetirar?: () => void; larga?: boolean; children: ReactNode };

/**
 * Janela de edição que entra pelo lado. Escape, o X e tocar fora perguntam primeiro, se houver trabalho por guardar.
 * Depois da pergunta só o botão "Descartar" deita fora: um segundo toque sem querer não conta como resposta.
 */
export function Gaveta({ titulo, aoFechar, aoGuardar, guardar = "Guardar", mexido, aDescartar, setADescartar, aoRetirar, larga = false, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = dialogo.current!;
    if (!d.open) d.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; d.close(); };
  }, []);
  const sair = () => (mexido ? setADescartar(true) : aoFechar());
  const escape = () => (aDescartar ? setADescartar(false) : sair());
  return (
    <dialog ref={dialogo} aria-labelledby="titulo-gaveta" 
      onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); escape(); } }}
      onCancel={(e) => { e.preventDefault(); escape(); }}
      // Ao segundo "voltar" do Android o navegador fecha a janela sem pedir licença. Com trabalho por guardar, abre-se outra vez.
      onClose={(e) => { if (mexido && e.currentTarget.isConnected) { e.currentTarget.showModal(); setADescartar(true); } else aoFechar(); }}
      onClick={(e) => { if (e.target === e.currentTarget) sair(); }} className="gaveta bg-branco" style={larga ? { width: "min(68rem, 100%)" } : undefined}>
      <form noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); aoGuardar(); }} className="flex h-full flex-col">
        <header className="flex items-center gap-3 border-b border-linha py-2 pr-2 pl-5">
          <h2 id="titulo-gaveta" className="titulo min-w-0 flex-1 truncate text-[1.75rem] leading-[1.15]">{titulo}</h2>
          <button type="button" onClick={sair} aria-label="Fechar" className="grid size-12 shrink-0 place-items-center"><Icone nome="fechar" /></button>
        </header>
        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        <footer className="border-t border-linha bg-branco px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {aDescartar ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2.5">
              <p className="font-semibold">Tem alterações por guardar.</p>
              <div className="flex gap-2"><button type="button" className="botao botao-pequeno botao-contorno" onClick={aoFechar}>Descartar</button><button type="button" className="botao botao-pequeno botao-capsula" onClick={() => setADescartar(false)}>Continuar a editar</button></div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {aoRetirar && <button type="button" onClick={aoRetirar} className="botao px-3 text-gravata-2 hover:bg-papel"><Icone nome="lixo" className="size-5" />Retirar</button>}
              <button type="submit" className="botao botao-capsula ml-auto min-w-40">{guardar}</button>
            </div>
          )}
        </footer>
      </form>
    </dialog>
  );
}
