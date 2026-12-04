import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import data from "../src/web/data/arquivo.json";
import { ARQUIVO_SLUGS } from "../src/web/lib/arquivo-slugs";
import { buildSitemap } from "../src/api/lib/sitemap";
import { follow } from "./helpers/vercel-redirects";

const LANGS = ["pt", "en", "es"] as const;
const prefix = { pt: "", en: "/en", es: "/es" };
const sitemap = buildSitemap([], []);
const dist = join(import.meta.dir, "..", "dist");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

describe("33 páginas do site antigo: dados", () => {
  test("33 endereços únicos, iguais à lista de rotas", () => {
    expect(data.pages.map((p) => p.slug)).toEqual(ARQUIVO_SLUGS);
    expect(new Set(ARQUIVO_SLUGS).size).toBe(33);
  });
  test("cada idioma tem nome e texto próprios, sem travessão", () => {
    for (const l of LANGS) {
      expect(new Set(data.pages.map((p) => p[l].body)).size).toBe(33);
      expect(new Set(data.pages.map((p) => p[l].name)).size).toBe(33);
      expect(data.common[l].meta.length).toBeLessThanOrEqual(155);
    }
    expect(JSON.stringify(data)).not.toMatch(/[—–]/);
  });
  test("espanhol chama ração de alimento balanceado, não de porção de comida", () => {
    expect(JSON.stringify(data.pages.map((p) => p.es))).not.toMatch(/\braci(ón|ones)\b/i);
  });
});

describe("33 páginas: endereços", () => {
  test("nenhuma é redirecionada, nos 3 idiomas", () => {
    const redirected = ARQUIVO_SLUGS.flatMap((s) => LANGS.map((l) => `${prefix[l]}/${s}`)).filter((u) => follow(u).hops.length);
    expect(redirected).toEqual([]);
  });
  test("os outros banners antigos continuam indo para a home", () => {
    expect(follow("/banner-home").final).toBe("/");
  });
  test("entram no sitemap uma vez por idioma", () => {
    for (const s of ARQUIVO_SLUGS) for (const l of LANGS) expect(sitemap.split(`<loc>https://www.demakine.com.br${prefix[l]}/${s}</loc>`).length).toBe(2);
  });
});

// precisa do build (dist/)
describe("33 páginas: HTML pronto", () => {
  test("título, descrição, canonical, hreflang, texto, botões e imagem", () => {
    for (const p of data.pages)
      for (const l of LANGS) {
        const file = join(dist, `${prefix[l]}/${p.slug}.html`);
        expect(existsSync(file)).toBe(true);
        const html = readFileSync(file, "utf8");
        const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
        const seo: { title?: string; meta?: string } = p[l];
        expect(html).toContain(`<title>${esc(seo.title ?? `${p[l].name} - Demakine`)}</title>`);
        expect(html).toContain(`<meta name="description" content="${esc(seo.meta ?? data.common[l].meta)}"`);
        expect(html).toContain(`<link rel="canonical" href="https://www.demakine.com.br${prefix[l]}/${p.slug}"`);
        expect(html.match(/rel="alternate" hreflang=/g)?.length).toBe(4);
        expect(main.match(/<h1/g)?.length).toBe(1);
        expect(main).toContain(data.common[l].meta);
        expect(main).toContain(esc(p[l].body).slice(0, 60).split("&")[0]!);
        expect(main).toContain(`href="${prefix[l]}/produtos"`);
        expect(main).toContain(`href="${prefix[l]}/a-empresa"`);
        expect(main).toContain("/img/trajetoria/2025.webp");
      }
  });
  test("nenhuma aparece no menu nem no rodapé da home", () => {
    const home = readFileSync(join(dist, "index.html"), "utf8");
    for (const s of ARQUIVO_SLUGS) expect(home).not.toContain(`href="/${s}"`);
  });
});
