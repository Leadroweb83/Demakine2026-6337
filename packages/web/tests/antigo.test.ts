import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import index from "../src/web/data/antigo/index.json";
import { ANTIGO_PATHS } from "../src/web/lib/antigo-paths";
import { ANTIGO_DUPLICADOS, antigoMinusculo } from "../src/web/lib/antigo-types";
import { redirectItems } from "../src/api/lib/redirect-items";
import { follow, rules } from "./helpers/vercel-redirects";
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

describe("100 páginas do site antigo: nada redireciona mais", () => {
  test("nenhum dos 100 endereços tem regra no vercel.json", () => {
    expect(ANTIGO_PATHS.filter((p) => follow(p).hops.length)).toEqual([]);
  });
  test("com barra no final e parâmetro de anúncio: no máximo 1 salto, direto para a página", () => {
    for (const p of ANTIGO_PATHS) {
      const { final, hops } = follow(`${p}/?utm_source=x`);
      expect(final).toBe(`${p}?utm_source=x`);
      expect(hops).toHaveLength(1);
    }
  });
  test("as regras de padrão não deixam a barra final cair no redirect antigo (a Vercel testa a regra antes do 308)", () => {
    const re = rules.map((r) => r.source).filter((s) => s.startsWith("/gallery/"));
    expect(re).toHaveLength(1);
    const lookahead = new RegExp(`^${re[0]!.slice("/gallery/:path(".length, -1)}$`);
    for (const p of ANTIGO_PATHS.filter((x) => x.startsWith("/gallery/"))) {
      const slug = p.slice("/gallery/".length);
      expect(lookahead.test(slug)).toBe(false);
      expect(lookahead.test(`${slug}/`)).toBe(false);
    }
    expect(lookahead.test("outra-foto")).toBe(true);
    expect(lookahead.test("seara/anexo")).toBe(true);
  });
  test("o que não voltou continua redirecionando", () => {
    for (const [from, to] of [
      ["/gallery/outra-foto", "/clientes"],
      ["/gallery/seara/anexo", "/clientes"],
      ["/gallery-category/x", "/clientes"],
      ["/contato-2/foto", "/contato"],
      ["/nossos-produtos/page/2", "/produtos"],
      ["/trabalhe-conosco/vaga", "/vagas"],
      ["/linha-transporte/x", "/produtos"],
      ["/empacotamento-e-costura", "/maquinas-de-costurar-sacos"],
      ["/en/blog/batatec-2024-demakine-marcou-presenca-de-sucesso", "/en/blog/demakine-na-5a-edicao-da-batatec"],
    ] as const)
      expect(follow(from).final).toBe(to);
  });
  test("o painel não entrega mais regra com origem nos 100; as outras ficam", () => {
    const row = (fromPath: string) => ({ fromPath, toPath: "/produtos", permanent: true });
    expect(redirectItems([row("/gallery/seara"), row("/esteira-industrial"), row("/vagas/vendedor")])).toEqual([
      { from: "/vagas/vendedor", to: "/produtos", permanent: true },
    ]);
  });
});

describe("imagens com medida errada no site antigo", () => {
  const stars = (blocks("/nossos-clientes") as { t: string; src?: string; w?: number; h?: number }[]).filter((b) => b.src?.endsWith("Avaliacao-5-estrelas.svg"));
  test("a medida segue a proporção do arquivo (1000x230), senão a página pula ao carregar", () => {
    expect(stars.length).toBeGreaterThan(0);
    for (const b of stars) expect([b.w, b.h]).toEqual([70, 16]);
  });
  test("imagem pequena sai no tamanho dela, não esticada na largura da coluna", () => {
    const h = readFileSync(join(dist, "nossos-clientes.html"), "utf8");
    const imgs = h.match(/<img[^>]+Avaliacao-5-estrelas\.svg[^>]*>/g) ?? [];
    expect(imgs.length).toBeGreaterThan(0);
    for (const img of imgs) expect(img).toContain('style="max-width:70px"');
  });
});

describe("achados da revisão", () => {
  type B = { t: string; src?: string; href?: string; w?: number };
  const name = (src: string) => src.split("/").pop()!.replace(/-\d+x\d+(?=\.\w+$)/, "");
  test("a mesma foto não aparece duas vezes na página (versão celular/computador e miniaturas do antigo)", () => {
    for (const p of index) {
      const photos = (blocks(p.path) as B[]).filter((b) => b.t === "img" && !b.src!.endsWith(".svg")).map((b) => name(b.src!));
      expect([p.path, photos.length - new Set(photos).size]).toEqual([p.path, 0]);
    }
  });
  test("todo link interno leva a uma página que existe, sem depender de redirect (o clique não passa pela Vercel)", () => {
    const pages = new Set([...[...sitemap.matchAll(/<loc>https:\/\/www\.demakine\.com\.br([^<]*)<\/loc>/g)].map((m) => m[1] || "/"), ...ANTIGO_PATHS]);
    const broken = index.flatMap((p) => (blocks(p.path) as B[]).filter((b) => b.t === "link" && b.href!.startsWith("/") && !pages.has(b.href!)).map((b) => `${p.path} -> ${b.href}`));
    expect(broken).toEqual([]);
  });
  test("nenhuma imagem é ampliada além da própria largura", () => {
    for (const p of index) {
      const imgs = readFileSync(join(dist, `${p.path.slice(1)}.html`), "utf8").match(/<img[^>]+wp-content[^>]*>/g) ?? [];
      for (const img of imgs) expect(img).toContain(`style="max-width:${img.match(/width="(\d+)"/)![1]}px"`);
    }
  });
  test("o formulário de vaga do antigo leva para /vagas", () => {
    const links = (blocks("/trabalhe-conosco") as B[]).filter((b) => b.t === "link").map((b) => b.href);
    expect(links).toContain("/vagas");
    expect(links).not.toContain("/contato");
  });
  test("endereço em MAIÚSCULA aponta para a versão minúscula; os outros, não", () => {
    expect(antigoMinusculo("/Gallery/Seara")).toBe("/gallery/seara");
    expect(antigoMinusculo("/ESTEIRA-INDUSTRIAL")).toBe("/esteira-industrial");
    expect(antigoMinusculo("/esteira-industrial")).toBeUndefined();
    expect(antigoMinusculo("/Nao-Existe")).toBeUndefined();
  });
});
