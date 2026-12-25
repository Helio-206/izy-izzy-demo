"use client";

import { useId, useRef, useState } from "react";
import { cenarioDe, familiaDe } from "@/dominio/cor";
import { NOMES_FAMILIA, NOMES_OCASIAO } from "@/dominio/catalogo";
import { errosPorCampo, esquemaProduto, FAMILIAS, OCASIOES, type Cor, type Familia, type Produto } from "@/dominio/esquemas";
import { guardarEm, identificadorNovo, retirarProduto } from "@/dominio/painel";
import { formatarKwanzas, lerKwanzas } from "@/dominio/preco";
import { precoDe } from "@/dominio/promocoes";
import { CHAVES_GRELHA, GRELHAS, type ChaveGrelha } from "@/dominio/tamanhos";
import { useAgora, useCatalogo } from "@/estado/loja";
import { mudarCatalogo } from "@/estado/rascunho";
import { Campo } from "../Campo";
import { Preco } from "../catalogo/Preco";
import { Estudio } from "../figura/Estudio";
import { Figura, nomesDeFiguras, registo } from "../figura/Figura";
import { NoSitio } from "../figura/Pendurado";
import { Icone } from "../Icone";
import { reduzirFotografia } from "./ficheiros";
import { Gaveta } from "./Gaveta";
import { Interruptor } from "./Interruptor";

const linhas = (texto: string, corte: string | RegExp) => texto.split(corte).map((l) => l.trim()).filter(Boolean);
const PRETO = "#1f2024";

export function EditorArtigo({ inicial, novo, aoFechar }: { inicial: Produto; novo: boolean; aoFechar: () => void }) {
  const id = useId();
  const catalogo = useCatalogo();
  const agora = useAgora();
  const [artigo, setArtigo] = useState(inicial);
  const [corId, setCorId] = useState(inicial.cores[0]!.id);
  const [preco, setPreco] = useState(inicial.preco === null ? "" : formatarKwanzas(inicial.preco).replace(" Kz", ""));
  const [inclui, setInclui] = useState(inicial.inclui.join("\n"));
  const [sinonimos, setSinonimos] = useState(inicial.sinonimos.join(", "));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mexido, setMexido] = useState(false);
  const [aDescartar, setADescartar] = useState(false);
  const [fotografia, setFotografia] = useState<"" | "a-preparar" | "falhou">("");
  /** As cores que a loja ainda não disse quais são: num artigo novo, a que lá está é só para não estar vazio. */
  const [porDizer, setPorDizer] = useState(() => new Set(novo ? inicial.cores.map((c) => c.id) : []));
  const [daFotografia, setDaFotografia] = useState<string | null>(() => (novo && inicial.cores[0]!.imagem ? inicial.cores[0]!.id : null));
  const ficheiro = useRef<HTMLInputElement>(null);
  const campos = useRef<HTMLDivElement>(null);

  const mudar = (parte: Partial<Produto>) => { setMexido(true); setADescartar(false); setArtigo((a) => ({ ...a, ...parte })); };
  const cor = artigo.cores.find((c) => c.id === corId) ?? artigo.cores[0]!;
  const dita = (corDita: string) => { setPorDizer((s) => new Set([...s].filter((x) => x !== corDita))); setDaFotografia(null); };
  const mudarCor = (parte: Partial<Cor>) => mudar({ cores: artigo.cores.map((c) => (c.id === cor.id ? { ...c, ...parte } : c)) });
  const lido = lerKwanzas(preco);

  const juntarCor = () => {
    const tecido = "#8c2438";
    const nova: Cor = { id: identificadorNovo("cor nova", artigo.cores.map((c) => c.id)), nome: "", familia: familiaDe(tecido), tecido, cenario: cenarioDe(tecido), imagem: null };
    mudar({ cores: [...artigo.cores, nova] });
    setPorDizer((s) => new Set([...s, nova.id]));
    setCorId(nova.id);
    requestAnimationFrame(() => document.getElementById(`${id}-cor-nome`)?.focus());
  };
  const retirarCor = () => { const resto = artigo.cores.filter((c) => c.id !== cor.id); mudar({ cores: resto }); setCorId(resto[0]!.id); };

  async function receberFotografia(f: File | undefined) {
    if (!f) return;
    setFotografia("a-preparar");
    try {
      const { imagem, cenario, tecido, familia } = await reduzirFotografia(f);
      // Se a loja ainda não disse que cor é, diz-se a que está na fotografia. Fica à vista, para se emendar.
      const adivinha = porDizer.has(cor.id);
      mudarCor({ imagem, cenario, ...(adivinha && { tecido, familia, nome: NOMES_FAMILIA[familia] }) });
      setDaFotografia(adivinha ? cor.id : null);
      setFotografia("");
    } catch { setFotografia("falhou"); }
  }

  function guardar() {
    const nomeDaCor = (c: Cor) => c.nome.trim() || NOMES_FAMILIA[c.familia];
    const ids: string[] = [];
    const cores = artigo.cores.map((c) => { const i = /^cor-nova/.test(c.id) ? identificadorNovo(nomeDaCor(c), [...ids, ...artigo.cores.map((x) => x.id)]) : c.id; ids.push(i); return { ...c, id: i, nome: nomeDaCor(c) }; });
    const pronto: Produto = {
      ...artigo, cores, id: novo ? identificadorNovo(artigo.nome, catalogo.produtos.map((p) => p.id)) : inicial.id,
      inclui: linhas(inclui, "\n"), sinonimos: linhas(sinonimos, ","), preco: lido.ok ? lido.valor : null,
      ...(lido.ok && lido.valor === inicial.preco ? {} : { precoFonte: "exemplo" as const, precoPublicadoEm: null }),
    };
    const r = esquemaProduto.safeParse(pronto);
    const novos = r.success ? {} : errosPorCampo(r.error);
    if (!lido.ok) novos.preco = lido.erro;
    if (catalogo.produtos.some((p) => p.id !== inicial.id && p.referencia.toLowerCase() === pronto.referencia.trim().toLowerCase())) novos.referencia = "já existe um artigo com esta referência.";
    setErros(novos);
    if (Object.keys(novos).length || !r.success) {
      // O erro pode estar numa cor que não é a que se está a ver.
      const corMa = Object.keys(novos).map((k) => /^cores\.(\d+)\./.exec(k)?.[1]).find(Boolean);
      if (corMa) setCorId(artigo.cores[Number(corMa)]!.id);
      requestAnimationFrame(() => campos.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (mudarCatalogo((c) => ({ ...c, produtos: guardarEm(c.produtos, r.data) }), `${r.data.nome}: guardado`)) aoFechar();
  }

  /** O erro de um campo, ou de uma das linhas dele ("inclui.10" também é do campo "inclui"). */
  const erroDe = (campo: string) => erros[campo] ?? Object.entries(erros).find(([k]) => k.startsWith(`${campo}.`))?.[1];
  const invalido = (campo: string) => ({ "aria-invalid": Boolean(erroDe(campo)), "aria-describedby": erroDe(campo) ? `${id}-${campo}-erro` : undefined });
  const erroDaCor = Object.entries(erros).find(([k]) => k.startsWith(`cores.${artigo.cores.indexOf(cor)}.`))?.[1];
  const COM_CAMPO = /^(nome|preco|referencia|resumo|descricao|inclui|sinonimos|tamanhos|cores\.)/;
  const outros = Object.entries(erros).filter(([k]) => !COM_CAMPO.test(k)).map(([, m]) => m);
  const final = precoDe({ ...artigo, id: inicial.id, preco: lido.ok ? lido.valor : null }, catalogo.promocoes, agora);
  const deGala = Boolean(artigo.partes.lapela);

  return (
    <Gaveta larga titulo={novo ? "Novo artigo" : artigo.nome || "Editar artigo"} aoFechar={aoFechar} aoGuardar={guardar} guardar="Guardar artigo" mexido={mexido} aDescartar={aDescartar} setADescartar={setADescartar} aoRetirar={novo ? undefined : () => { if (mudarCatalogo((c) => retirarProduto(c, inicial.id), `${inicial.nome}: retirado`)) aoFechar(); }}>
      <div ref={campos} className="md:grid md:min-h-full md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="md:sticky md:top-0 md:self-start">
          <Estudio cor={cor.cenario} luz={artigo.categoria === "noivos" ? "noite" : "dia"} className="h-[calc(44*var(--dvh))] overflow-hidden md:h-[calc(100*var(--dvh)-26.500rem)] md:min-h-80">
            <div className="absolute inset-y-0 left-1/2 aspect-[5/9] h-full -translate-x-1/2 data-cheia:inset-x-0 data-cheia:left-0 data-cheia:aspect-auto data-cheia:translate-x-0" data-cheia={cor.imagem ? "" : undefined}><NoSitio produto={artigo} cor={cor} medida="17rem" prioridade alt={`Como fica: ${artigo.nome || "artigo novo"}, ${cor.nome}`} /></div>
            <p className={`absolute bottom-0 left-0 z-4 px-4 pb-3 ${cor.imagem ? "bg-branco/85 pt-2 text-noite" : ""}`}><span key={cor.nome} className="titulo block text-[1.75rem]">{cor.nome || NOMES_FAMILIA[cor.familia]}</span><Preco {...final} className="text-[0.9375rem] font-semibold" /></p>
          </Estudio>
          <div className="border-b border-linha p-4 md:border-r md:border-b-0">
            <div role="group" aria-label="Cores do artigo" className="flex flex-wrap items-center gap-2">
              {artigo.cores.map((c) => <button key={c.id} type="button" aria-pressed={c.id === cor.id} aria-label={c.nome || "Cor nova"} title={c.nome} onClick={() => setCorId(c.id)} className="grid size-11 place-items-center rounded-full aria-pressed:shadow-[inset_0_0_0_2.5px_var(--color-noite)]"><span className="size-8 rounded-full shadow-[inset_0_0_0_1px_rgb(19_31_55/0.25)]" style={{ background: c.tecido }} /></button>)}
              {artigo.cores.length < 12 && <button type="button" onClick={juntarCor} className="opcao"><Icone nome="mais" className="size-5" />Juntar cor</button>}
            </div>
            <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-end gap-2.5">
              <label className="relative block size-13 cursor-pointer overflow-hidden shadow-[inset_0_0_0_1px_#7d879d] has-focus-visible:outline-[2.5px] has-focus-visible:outline-offset-3 has-focus-visible:outline-noite" style={{ background: cor.tecido }}>
                <span className="sr-only">Cor do tecido</span>
                <input type="color" value={cor.tecido} onChange={(e) => { const t = e.target.value; dita(cor.id); mudarCor({ tecido: t, familia: familiaDe(t), ...(cor.imagem ? {} : { cenario: cenarioDe(t) }) }); }} className="absolute inset-0 size-full cursor-pointer opacity-0" />
              </label>
              <Campo id={`${id}-cor-nome`} etiqueta="Nome da cor"><input id={`${id}-cor-nome`} aria-invalid={Boolean(erroDaCor)} aria-describedby={erroDaCor ? `${id}-cor-erro` : undefined} className="campo py-2" maxLength={40} placeholder={NOMES_FAMILIA[cor.familia]} value={cor.nome} onChange={(e) => { dita(cor.id); mudarCor({ nome: e.target.value }); }} /></Campo>
              <Campo id={`${id}-familia`} etiqueta="Filtro"><select id={`${id}-familia`} className="campo py-2" value={cor.familia} onChange={(e) => { dita(cor.id); mudarCor({ familia: e.target.value as Familia }); }}>{FAMILIAS.map((f) => <option key={f} value={f}>{NOMES_FAMILIA[f]}</option>)}</select></Campo>
            </div>
            {erroDaCor && <p id={`${id}-cor-erro`} role="alert" className="mt-1.5 text-[0.9375rem] font-semibold text-gravata-2 first-letter:uppercase">{erroDaCor}</p>}
            {daFotografia === cor.id && <p role="status" className="mt-2.5 text-[0.9375rem] leading-snug font-semibold">A cor tirou-se da fotografia. Se não for bem esta, escreva o nome certo.</p>}
            <p className="mt-2.5 text-[0.9375rem] leading-snug text-noite-2">{cor.imagem ? "Uma fotografia sua fica com a cor que traz. Para vestir todas as cores tem de ser preparada: é um trabalho que se faz à parte, uma vez por modelo." : "Toque no quadrado e escolha a cor: o fato muda logo."}</p>
            <div className="mt-2 flex flex-wrap gap-x-5">
              <button type="button" onClick={() => ficheiro.current?.click()} disabled={fotografia === "a-preparar"} className="ligacao py-2 text-[0.9375rem]">{fotografia === "a-preparar" ? "A preparar…" : cor.imagem ? "Trocar a fotografia desta cor" : "Pôr fotografia desta cor"}</button>
              {cor.imagem && <button type="button" onClick={() => mudarCor({ imagem: null, cenario: cenarioDe(cor.tecido) })} className="ligacao py-2 text-[0.9375rem]">Tirar a fotografia</button>}
              {artigo.cores.length > 1 && <button type="button" onClick={retirarCor} className="ligacao py-2 text-[0.9375rem] text-gravata-2">Retirar esta cor</button>}
              <input ref={ficheiro} type="file" accept="image/*" hidden data-testid="fotografia" onChange={(e) => { void receberFotografia(e.target.files?.[0]); e.target.value = ""; }} />
            </div>
            {fotografia === "falhou" && <p role="alert" className="mt-1 font-semibold text-gravata-2">Essa fotografia não abriu. Experimente JPG, PNG ou WebP.</p>}
          </div>
        </div>

        <div className="grid content-start gap-5 p-4 sm:grid-cols-2 md:p-6">
          {outros.length > 0 && <p role="alert" className="font-semibold text-gravata-2 first-letter:uppercase sm:col-span-2">{outros.join(" ")}</p>}
          <Campo id={`${id}-nome`} etiqueta="Nome" erro={erros.nome} className="sm:col-span-2"><input id={`${id}-nome`} className="campo" maxLength={70} autoComplete="off" value={artigo.nome} onChange={(e) => mudar({ nome: e.target.value })} {...invalido("nome")} /></Campo>
          <Campo id={`${id}-preco`} etiqueta="Preço em kwanzas" erro={erros.preco} ajuda={erros.preco ? undefined : "Vazio mostra “Preço sob consulta”."}><input id={`${id}-preco`} className="campo algarismos" inputMode="numeric" autoComplete="off" value={preco} onChange={(e) => { setMexido(true); setPreco(e.target.value); }} {...invalido("preco")} /></Campo>
          <Campo id={`${id}-referencia`} etiqueta="Referência" erro={erros.referencia}><input id={`${id}-referencia`} className="campo algarismos" maxLength={40} autoComplete="off" value={artigo.referencia} onChange={(e) => mudar({ referencia: e.target.value })} {...invalido("referencia")} /></Campo>
          <Campo id={`${id}-categoria`} etiqueta="Categoria"><select id={`${id}-categoria`} className="campo" value={artigo.categoria} onChange={(e) => mudar({ categoria: e.target.value })}>{catalogo.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></Campo>
          <Campo id={`${id}-grelha`} etiqueta="Tipo de tamanho"><select id={`${id}-grelha`} className="campo" value={artigo.grelha} onChange={(e) => { const g = e.target.value as ChaveGrelha; mudar({ grelha: g, tamanhos: g === "fato" || g === "safari" ? GRELHAS[g].tamanhos.filter((t) => Number(t) >= 46 && Number(t) <= 58) : GRELHAS[g].tamanhos }); }}>{CHAVES_GRELHA.map((g) => <option key={g} value={g}>{GRELHAS[g].nome}</option>)}</select></Campo>
          {artigo.grelha !== "unico" && (
            <fieldset className="sm:col-span-2" aria-describedby={erros.tamanhos ? `${id}-tamanhos-erro` : undefined}>
              <legend className="mb-1.5 font-semibold">Tamanhos</legend>
              <div className="flex flex-wrap gap-1.5">{GRELHAS[artigo.grelha].tamanhos.map((t) => { const tem = artigo.tamanhos.includes(t); return <button key={t} type="button" aria-pressed={tem} onClick={() => mudar({ tamanhos: GRELHAS[artigo.grelha].tamanhos.filter((x) => (x === t ? !tem : artigo.tamanhos.includes(x))) })} className="opcao algarismos min-w-13 px-3">{t}</button>; })}</div>
              {erros.tamanhos && <p id={`${id}-tamanhos-erro`} role="alert" className="mt-1.5 font-semibold text-gravata-2 first-letter:uppercase">{erros.tamanhos}</p>}
            </fieldset>
          )}
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 font-semibold">Ocasiões</legend>
            <div className="flex flex-wrap gap-1.5">{OCASIOES.map((o) => { const tem = artigo.ocasioes.includes(o); return <button key={o} type="button" aria-pressed={tem} onClick={() => mudar({ ocasioes: OCASIOES.filter((x) => (x === o ? !tem : artigo.ocasioes.includes(x))) })} className="opcao">{NOMES_OCASIAO[o]}</button>; })}</div>
          </fieldset>
          <Campo id={`${id}-resumo`} etiqueta="Numa frase" erro={erros.resumo} opcional className="sm:col-span-2"><input id={`${id}-resumo`} className="campo" maxLength={140} value={artigo.resumo} onChange={(e) => mudar({ resumo: e.target.value })} {...invalido("resumo")} /></Campo>
          <Campo id={`${id}-descricao`} etiqueta="Descrição" erro={erros.descricao} opcional className="sm:col-span-2"><textarea id={`${id}-descricao`} className="campo" rows={3} maxLength={900} value={artigo.descricao} onChange={(e) => mudar({ descricao: e.target.value })} {...invalido("descricao")} /></Campo>
          <Campo id={`${id}-inclui`} etiqueta="O que vem" opcional ajuda="Uma peça por linha." erro={erroDe("inclui")}><textarea id={`${id}-inclui`} {...invalido("inclui")} className="campo" rows={3} value={inclui} onChange={(e) => { setMexido(true); setInclui(e.target.value); }} /></Campo>
          <Campo id={`${id}-sinonimos`} etiqueta="Outros nomes" opcional ajuda="Separados por vírgulas. A pesquisa também os encontra." erro={erroDe("sinonimos")}><textarea id={`${id}-sinonimos`} {...invalido("sinonimos")} className="campo" rows={3} value={sinonimos} onChange={(e) => { setMexido(true); setSinonimos(e.target.value); }} /></Campo>
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 font-semibold">Modelo de base</legend>
            <p className="mb-2.5 text-[0.9375rem] leading-snug text-noite-2">Uma imagem serve para todas as cores. Na loja verdadeira estariam aqui os modelos da Izy Izzy.</p>
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
              {nomesDeFiguras.map((n) => { const f = registo[n]!; const alto = f.altura > f.largura * 1.6; return <button key={n} type="button" aria-pressed={artigo.figura === n} aria-label={f.nome} title={f.nome} onClick={() => mudar({ figura: artigo.figura === n ? null : n })} className={`flex aspect-[3/4] justify-center overflow-hidden bg-papel aria-pressed:shadow-[0_0_0_3px_var(--color-gravata)] ${alto ? "items-start pt-1" : "items-center p-1"}`}><Figura nome={n} tecido={cor.tecido} medida="6rem" className={alto ? "w-[96%] shrink-0" : "w-full"} /></button>; })}
            </div>
          </fieldset>
          {artigo.figura && registo[artigo.figura]!.panos.includes("l") && <Interruptor mostrar ligado={deGala} etiqueta="Lapela, calça e laço pretos" aoMudar={(v) => mudar({ partes: v ? { lapela: PRETO, calca: PRETO, laco: PRETO } : { lapela: null, calca: null, laco: null } })} className="sm:col-span-2" />}
          <div className="flex flex-wrap gap-x-8 gap-y-1 border-t border-linha pt-4 sm:col-span-2">
            <Interruptor mostrar ligado={artigo.visivel} etiqueta="À vista na loja" aoMudar={(visivel) => mudar({ visivel })} />
            {(artigo.grelha === "fato" || artigo.grelha === "safari") && <Interruptor mostrar ligado={artigo.destaque} etiqueta="No varão da página inicial" aoMudar={(destaque) => mudar({ destaque })} />}
          </div>
        </div>
      </div>
    </Gaveta>
  );
}
