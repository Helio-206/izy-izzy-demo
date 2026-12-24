/** Lê um telemóvel de Angola escrito ou colado de qualquer maneira. Devolve "939 129 152", ou null se não for um número completo. */
export function lerTelefone(escrito: string): string | null {
  const limpo = escrito.replace(/[\s().-]/g, "").replace(/^(?:\+|00)?244(?=9\d{8}$)/, "");
  return /^9\d{8}$/.test(limpo) ? limpo.replace(/^(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3") : null;
}
