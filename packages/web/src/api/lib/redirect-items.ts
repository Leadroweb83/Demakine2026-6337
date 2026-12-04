import { ANTIGO_SET } from "../../web/lib/antigo-paths";
import { LANDING_SLUGS } from "../../web/lib/landing-slugs";

const LANDING = new Set<string>(LANDING_SLUGS.map((slug) => `/${slug}`));

/**
 * O que o middleware recebe de /api/redirects. Endereços do site antigo que voltaram como página própria
 * ficam de fora: a regra deles no painel continua no banco, mas não é mais aplicada.
 */
export function redirectItems(rows: { fromPath: string; toPath: string; permanent: boolean }[]) {
  return rows.filter((r) => !ANTIGO_SET.has(r.fromPath) && !LANDING.has(r.fromPath)).map((r) => ({ from: r.fromPath, to: r.toPath, permanent: r.permanent }));
}
