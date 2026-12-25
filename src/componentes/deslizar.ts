/** Faz uma mudança e leva os elementos, a deslizar, do sítio onde estavam para o sítio novo. O principal passa por cima dos outros. */
export function deslizar(quais: string, principal: string, mudar: () => void) {
  const elementos = () => [...document.querySelectorAll<HTMLElement>(quais)];
  const antes = new Map(elementos().map((e) => [e.id, e.getBoundingClientRect()]));
  mudar();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const e of elementos()) {
    const de = antes.get(e.id);
    if (!de) continue;
    const para = e.getBoundingClientRect();
    const [x, y] = [de.left - para.left, de.top - para.top];
    if (Math.abs(x) + Math.abs(y) < 1) continue;
    const zIndex = e.id === principal ? 2 : 1;
    e.animate([{ transform: `translate(${x}px, ${y}px)`, zIndex }, { transform: "none", zIndex }], { duration: 560, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" });
  }
}
