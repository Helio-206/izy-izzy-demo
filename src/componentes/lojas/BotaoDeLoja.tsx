/** Um botão de camisa. Quando a loja é a escolhida, a linha vermelha passa pelos quatro furos e prende-o. */
export function BotaoDeLoja({ cosido, className = "" }: { cosido: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <circle cx="32" cy="34" r="29" fill="#0b1426" opacity=".16" />
      <circle cx="32" cy="32" r="29" fill="#f7f5ee" stroke="#131f37" strokeOpacity=".22" />
      <circle cx="32" cy="32" r="21.500" fill="none" stroke="#131f37" strokeOpacity=".18" strokeWidth="3" />
      {[[25, 25], [39, 25], [25, 39], [39, 39]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.600" fill="#131f37" />)}
      <g fill="none" stroke="#c23b35" strokeWidth="4.200" strokeLinecap="round" pathLength="1">
        {["M25 25 39 39", "M39 25 25 39"].map((d, i) => (
          <path key={d} d={d} pathLength="1" strokeDasharray="1" style={{ strokeDashoffset: cosido ? 0 : 1, opacity: cosido ? 1 : 0, transition: `stroke-dashoffset .35s ${i * 0.22}s cubic-bezier(.3,0,.1,1), opacity .01s ${cosido ? i * 0.22 : 0.4}s` }} />
        ))}
      </g>
    </svg>
  );
}
