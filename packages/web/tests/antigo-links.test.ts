import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import content from "../src/web/data/content.json";
import { ANTIGO_SET } from "../src/web/lib/antigo-paths";
import { ANTIGO_LINKS } from "../src/web/lib/antigo-links";
import { landingFor } from "../src/web/lib/landing-pages";

const PRINCIPAIS = [
  "/rosca-transportadora", "/esteira-transportadora-para-granel", "/rosca-chupim", "/elevador-de-canecas",
  "/esteira-para-carregar-caminhao", "/elevador-de-sacaria", "/esteira-transportadora-para-sacaria", "/esteira-de-reciclagem",
  "/fabricante-de-esteiras-transportadoras", "/peneira-para-carvao", "/esteira-transportadora-dalla",
  "/esteira-transportadora-de-caixas-e-pacotes",
];
const dist = join(import.meta.dir, "..", "dist");
const origens = Object.entries(ANTIGO_LINKS);

describe("links para as 12 páginas antigas com mais cliques", () => {
  test("toda origem é um produto ou um post que existe", () => {
    const validas = new Set([...content.products.map((p) => `/produtos/${p.slug}`), ...content.posts.map((p) => `/blog/${p.slug}`)]);
    expect(origens.map(([o]) => o).filter((o) => !validas.has(o))).toEqual([]);
  });
  test("todo destino é uma página antiga que existe, e as 12 recebem link", () => {
    const destinos = new Set(origens.flatMap(([, l]) => l.map((x) => x.href)));
    // três ganharam texto novo (piloto do lote 4) e hoje são páginas de content/landing
    expect([...destinos].filter((d) => !ANTIGO_SET.has(d) && !landingFor(d))).toEqual([]);
    expect(PRINCIPAIS.filter((p) => !destinos.has(p))).toEqual([]);
  });
  // precisa do build (dist/)
  test("os links saem no HTML pronto em português e não nas versões em inglês e espanhol", () => {
    for (const [origem, links] of origens) {
      const pt = readFileSync(join(dist, `${origem}.html`), "utf8");
      const main = pt.slice(pt.indexOf("<main"), pt.indexOf("</main>"));
      for (const l of links) expect(main).toContain(`href="${l.href}"`);
      for (const prefixo of ["/en", "/es"]) {
        const arquivo = join(dist, `${prefixo}${origem}.html`);
        if (!existsSync(arquivo)) continue;
        const html = readFileSync(arquivo, "utf8");
        for (const l of links) expect(html).not.toContain(`href="${prefixo}${l.href}"`);
      }
    }
  });
});
