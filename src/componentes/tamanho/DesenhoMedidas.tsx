/** Um casaco e umas calças de molde, com a fita no sítio que se está a medir. */
export function DesenhoMedidas({ activa, className = "" }: { activa: "peito" | "cintura" | "altura"; className?: string }) {
  const fita = (qual: string, d: string) => <path d={d} pathLength="1" fill="none" stroke="#c23b35" strokeWidth="5" strokeLinecap="round" strokeDasharray="1" style={{ strokeDashoffset: activa === qual ? 0 : 1, opacity: activa === qual ? 1 : 0, transition: "stroke-dashoffset .6s cubic-bezier(.3,0,.1,1), opacity .15s" }} />;
  return (
    <svg viewBox="0 0 240 420" aria-hidden="true" focusable="false" className={className} fill="none" stroke="#131f37" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      {/* casaco */}
      <path fill="#fff" d="M94 20 62 32c-12 5-18 13-21 26L22 176c-1 7 2 10 8 11l20 3 12-72 2 96c0 5 3 8 8 8h96c5 0 8-3 8-8l2-96 12 72 20-3c6-1 9-4 8-11L199 58c-3-13-9-21-21-26l-32-12c-6 10-14 15-26 15S100 30 94 20Z" />
      <path d="M94 20 82 34l8 14-14 12 44 72 44-72-14-12 8-14-12-14M120 132v90M62 118l-4-40M178 118l4-40M80 168h24M136 168h24M150 84h22" />
      <circle cx="126" cy="146" r="3" /><circle cx="126" cy="172" r="3" />
      <path d="M103 34 120 56l17-22" />
      {/* calças */}
      <path fill="#fff" d="M74 232h92l8 172h-38l-16-112-16 112H66Z" />
      <path d="M74 244h92M120 232v60M92 250l-6 148M148 250l6 148" />
      {fita("peito", "M64 104c18 10 92 10 112 0")}
      {fita("cintura", "M74 240c20 8 72 8 92 0")}
      {fita("altura", "M226 14v394M218 14h16M218 408h16")}
    </svg>
  );
}
