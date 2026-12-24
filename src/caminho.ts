/** Prefixo quando o site vive numa subpasta (GitHub Pages). O <Link> do Next já o junta sozinho. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const ficheiro = (caminho: string) => `${BASE}${caminho}`;
