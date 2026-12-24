/** Prefixo quando o site vive numa subpasta (GitHub Pages). O <Link> do Next já o junta sozinho. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const ficheiro = (caminho: string) => `${BASE}${caminho}`;
/** O endereço onde o site está publicado, para as ligações que já vão escritas no HTML antes de haver JavaScript. */
export const ORIGEM = process.env.NEXT_PUBLIC_ORIGEM ?? "";
