import { ANTIGO_SET } from "./antigo-paths";

/** Blocos de conteúdo das páginas trazidas do site antigo (gerados por vite/legado/gerar.ts). */
export type Block =
  | { t: "h2" | "h3" | "p"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "table"; rows: string[][] }
  | { t: "img"; src: string; alt: string; w: number; h: number; cap?: string }
  | { t: "link"; text: string; href: string }
  | { t: "video"; id: string };

/**
 * Posts que já tinham sido unidos a outro em 10/11: o endereço antigo abre, mas aponta (canonical) para o post
 * que fica e não entra no sitemap, para os dois não disputarem a mesma busca.
 */
export const ANTIGO_DUPLICADOS: Record<string, string> = {
  "/blog/batatec-2024-demakine-marcou-presenca-de-sucesso": "/blog/demakine-na-5a-edicao-da-batatec",
  "/blog/demakine-marcou-presenca-na-agrishow-2024": "/blog/demakine-na-agrishow-2024",
};

/** Endereço antigo digitado ou linkado com MAIÚSCULA: devolve o certo (minúsculo), se for uma das páginas antigas. */
export function antigoMinusculo(path: string): string | undefined {
  const lower = path.toLowerCase();
  return lower !== path && ANTIGO_SET.has(lower) ? lower : undefined;
}
