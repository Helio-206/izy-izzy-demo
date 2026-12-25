import { ficheiro } from "@/caminho";

/** Um botão de camisa. Quando a loja é a escolhida, a linha vermelha passa pelos quatro furos e prende-o. */
export function BotaoDeLoja({ cosido, className = "" }: { cosido: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <circle cx="32.500" cy="35" r="28" fill="#0b1426" opacity=".2" />
      <image href={ficheiro("/img/botao.webp")} width="64" height="64" />
      {[[26, 26], [38, 26], [26, 38], [38, 38]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y! + 0.5} r="3.200" fill="#fff" opacity=".7" /><circle cx={x} cy={y} r="3.100" fill="#1b2438" /></g>)}
      <g fill="none" stroke="#c23b35" strokeWidth="3.800" strokeLinecap="round" pathLength="1">
        {["M26 26 38 38", "M38 26 26 38"].map((d, i) => (
          <path key={d} d={d} pathLength="1" strokeDasharray="1" style={{ strokeDashoffset: cosido ? 0 : 1, opacity: cosido ? 1 : 0, transition: `stroke-dashoffset .35s ${i * 0.22}s cubic-bezier(.3,0,.1,1), opacity .01s ${cosido ? i * 0.22 : 0.4}s` }} />
        ))}
      </g>
    </svg>
  );
}
