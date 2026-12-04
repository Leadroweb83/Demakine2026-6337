import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import content from "../src/web/data/content.json";
import en from "../src/web/i18n/en.json";
import es from "../src/web/i18n/es.json";
import { landingFor } from "../src/web/lib/landing-pages";
import { ANTIGO_SET } from "../src/web/lib/antigo-paths";
import { redirectItems } from "../src/api/lib/redirect-items";
import { buildSitemap } from "../src/api/lib/sitemap";

/** Piloto do lote 4 (PDF "Páginas de palavra-chave", 18/11): texto novo nos endereços antigos. Precisa do build. */
const PILOTO = [
  {
    slug: "rosca-chupim",
    title: "Rosca Chupim para Grãos, Tulha e Silo | Demakine",
    h1: "Rosca chupim: rosca transportadora móvel para grãos",
    produto: "rosca-transportadora-chupim",
    tituloProduto: "Rosca Chupim RTC5 a RTC15: Modelos e Ficha | Demakine",
    fotosAntigas: 14,
  },
  {
    slug: "elevador-de-canecas",
    title: "Elevador de Canecas para Grãos e Granel | Demakine",
    h1: "Elevador de canecas para grãos e granel",
    produto: "elevador-de-canecas",
    tituloProduto: "Elevador de Canecas: Ficha Técnica e Peças | Demakine",
    fotosAntigas: 25,
  },
  {
    slug: "esteira-transportadora-para-granel",
    title: "Esteira Transportadora para Granel e Grãos | Demakine",
    h1: "Esteira transportadora para granel: grãos, adubo, areia e brita",
    produto: "esteira-transportadora-para-granel",
    tituloProduto: "Esteira em V para Granel EV5 a EV12: Modelos | Demakine",
    fotosAntigas: 46,
  },
];

const sitemap = buildSitemap([], []);
const dist = (path: string) => readFileSync(join("dist", `${path}.html`), "utf8");
const products = (content as unknown as { products: { slug: string; seoTitle?: string }[] }).products;

describe("piloto do lote 4: três páginas de palavra-chave", () => {
  for (const p of PILOTO) {
    describe(`/${p.slug}`, () => {
      test("usa o título e o H1 do PDF e deixou de ser cópia antiga", () => {
        expect(landingFor(`/${p.slug}`)?.title).toBe(p.title);
        expect(landingFor(`/${p.slug}`)?.h1).toBe(p.h1);
        expect(ANTIGO_SET.has(`/${p.slug}`)).toBe(false);
      });
      test("redirecionamento do painel para esse endereço continua sem efeito", () => {
        expect(redirectItems([{ fromPath: `/${p.slug}`, toPath: `/produtos/${p.produto}`, permanent: true }])).toEqual([]);
      });
      test("está no sitemap, sem versão em inglês ou espanhol", () => {
        expect(sitemap).toContain(`<loc>https://www.demakine.com.br/${p.slug}</loc>`);
        expect(sitemap).not.toContain(`/en/${p.slug}<`);
      });
      test("HTML pronto: H1 novo, canonical próprio, link para o produto e as fotos antigas mantidas", () => {
        const html = dist(p.slug);
        expect(html).toContain(p.h1);
        expect(html).toContain(`<link rel="canonical" href="https://www.demakine.com.br/${p.slug}"`);
        expect(html).toContain(`href="/produtos/${p.produto}"`);
        const fotos = new Set([...html.matchAll(/<img[^>]+src="(\/wp-content\/[^"]+)"/g)].map((m) => m[1]));
        expect(fotos.size).toBeGreaterThanOrEqual(p.fotosAntigas - 2);
      });
      test("a página do produto passa a ter o título de modelo, e EN e ES não mudam", () => {
        expect(products.find((x) => x.slug === p.produto)?.seoTitle).toBe(p.tituloProduto);
        expect(dist(`produtos/${p.produto}`)).toContain(`<title>${p.tituloProduto}</title>`);
        for (const dict of [en, es] as Record<string, string>[]) expect(dict[p.tituloProduto]).toBeTruthy();
      });
    });
  }
});
