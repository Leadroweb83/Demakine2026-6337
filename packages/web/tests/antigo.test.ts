import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import index from "../src/web/data/antigo/index.json";
import { ANTIGO_PATHS } from "../src/web/lib/antigo-paths";
import { ANTIGO_DUPLICADOS } from "../src/web/lib/antigo-types";
import { buildSitemap } from "../src/api/lib/sitemap";
import { isTranslatedPath } from "../src/web/lib/i18n";

const dir = join(import.meta.dir, "..", "src", "web", "data", "antigo");
const file = (path: string) => join(dir, `${path.slice(1).replaceAll("/", "__")}.json`);
const blocks = (path: string) => JSON.parse(readFileSync(file(path), "utf8")) as { t: string; src?: string; w?: number; h?: number; href?: string }[];

describe("100 páginas do site antigo: dados", () => {
  test("100 caminhos únicos, cada um com arquivo, título e H1", () => {
    expect(index).toHaveLength(100);
    expect(new Set(index.map((p) => p.path)).size).toBe(100);
    for (const p of index) {
      expect(p.path).toMatch(/^\/[a-z0-9/-]+$/);
      expect(existsSync(file(p.path))).toBe(true);
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.h1.length).toBeGreaterThan(0);
    }
  });
  test("imagens têm endereço do site antigo e medidas; links nunca apontam para antigo.demakine", () => {
    for (const p of index)
      for (const b of blocks(p.path)) {
        if (b.t === "img") {
          expect(b.src).toStartWith("/wp-content/uploads/");
          expect(b.w! * b.h!).toBeGreaterThan(0);
        }
        if (b.t === "link") expect(b.href).not.toContain("antigo.demakine");
      }
  });
});

const dist = join(import.meta.dir, "..", "dist");
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const sitemap = buildSitemap([], []);

describe("100 páginas do site antigo: endereços", () => {
  test("a lista de rotas é a mesma do índice", () => expect([...ANTIGO_PATHS].sort()).toEqual(index.map((p) => p.path).sort()));
  test("só português: sem versão em inglês ou espanhol", () => {
    for (const path of ANTIGO_PATHS) {
      expect(isTranslatedPath(path)).toBe(false);
      expect(sitemap).not.toContain(`<loc>https://www.demakine.com.br/en${path}</loc>`);
    }
  });
  test("cada uma entra uma vez no sitemap (390 offline); os 2 posts duplicados ficam fora", () => {
    for (const path of ANTIGO_PATHS) expect(sitemap.split(`<loc>https://www.demakine.com.br${path}</loc>`).length).toBe(path in ANTIGO_DUPLICADOS ? 1 : 2);
    expect(Object.keys(ANTIGO_DUPLICADOS)).toHaveLength(2);
    expect(sitemap.match(/<loc>/g)?.length).toBe(390);
  });
});

// precisa do build (dist/)
describe("100 páginas do site antigo: HTML pronto", () => {
  const html = (path: string) => readFileSync(join(dist, `${path.slice(1)}.html`), "utf8");
  const mainOf = (h: string) => h.slice(h.indexOf("<main"), h.indexOf("</main>"));

  test("título, descrição, canonical, um só H1, sem hreflang", () => {
    for (const p of index) {
      const h = html(p.path);
      expect(h).toContain(`<title>${esc(p.title)}</title>`);
      expect(h).toContain(`<meta name="description" content="${esc(p.description)}"`);
      expect(h).toContain(`<link rel="canonical" href="https://www.demakine.com.br${ANTIGO_DUPLICADOS[p.path] ?? p.path}"`);
      expect(h).not.toMatch(/rel="alternate" hreflang=/);
      expect(mainOf(h).match(/<h1/g)?.length).toBe(1);
    }
  });
  test("imagens do conteúdo saem com lazy e medidas", () => {
    for (const p of index) {
      const imgs = mainOf(html(p.path)).match(/<img[^>]+wp-content[^>]*>/g) ?? [];
      expect(imgs.length).toBe(blocks(p.path).filter((b) => b.t === "img").length);
      for (const img of imgs) expect(img).toMatch(/loading="lazy"/);
      for (const img of imgs) expect(img).toMatch(/width="\d+" height="\d+"/);
    }
  });
  test("nenhuma fica órfã: toda página recebe link de outra das 100", () => {
    const linked = new Set(index.flatMap((p) => [...mainOf(html(p.path)).matchAll(/href="([^"#?]+)"/g)].map((m) => m[1]!).filter((h) => h !== p.path)));
    expect(ANTIGO_PATHS.filter((path) => !linked.has(path))).toEqual([]);
  });
  test("não entram no menu nem no rodapé da home", () => {
    const home = readFileSync(join(dist, "index.html"), "utf8");
    for (const path of ANTIGO_PATHS) expect(home).not.toContain(`href="${path}"`);
  });
});
