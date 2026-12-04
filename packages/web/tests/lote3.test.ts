import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vercel from "../vercel.json";
import { ANTIGO_SET } from "../src/web/lib/antigo-paths";
import { SOLUTIONS } from "../src/web/lib/landing-links";
import { landingFor } from "../src/web/lib/landing-pages";
import { buildSitemap } from "../src/api/lib/sitemap";

/** Lote 3 do PDF "Páginas de palavra-chave" (18/11): 7 páginas e o índice "Informações". Precisa do build. */
const LOTE3: [slug: string, title: string, h1: string][] = [
  ["informacoes", "Informações sobre Esteiras, Roscas e Elevadores | Demakine", "Informações sobre esteiras, roscas, elevadores e costura de sacaria"],
  ["correia-transportadora", "Correia Transportadora: Tipos e Qual Usar | Demakine", "Correia transportadora: tipos, aplicações e reposição"],
  ["canecas-para-elevador", "Canecas para Elevador de Grãos: Reposição | Demakine", "Canecas para elevador de grãos e granel"],
  ["rosca-transportadora-para-graos", "Rosca Transportadora para Grãos, Milho e Ração | Demakine", "Rosca transportadora para grãos, milho e ração"],
  ["esteira-transportadora-sob-medida", "Esteira Transportadora Sob Medida: Projeto | Demakine", "Esteira transportadora sob medida, do projeto à fabricação"],
  ["esteira-transportadora-inox", "Esteira Transportadora Inox para Alimentos | Demakine", "Esteira transportadora inox para indústria alimentícia"],
  ["manutencao-de-esteira-transportadora", "Manutenção de Esteira Transportadora e Peças | Demakine", "Manutenção de esteira transportadora: rotina, falhas e peças"],
  ["instalacao-de-esteira-transportadora", "Instalação de Esteira Transportadora: Checklist | Demakine", "Instalação de esteira transportadora: o que preparar antes da entrega"],
];

const dist = (path: string) => readFileSync(join("dist", `${path}.html`), "utf8");
const hrefs = (html: string) => new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!));
const sitemap = buildSitemap([], []);

describe("lote 3: as oito páginas", () => {
  for (const [slug, title, h1] of LOTE3) {
    test(`/${slug}: título e H1 do PDF, no sitemap, canonical próprio e sem marca de pendência`, () => {
      expect(landingFor(`/${slug}`)?.title).toBe(title);
      expect(landingFor(`/${slug}`)?.h1).toBe(h1);
      expect(JSON.stringify(landingFor(`/${slug}`))).not.toContain("CONFIRMAR");
      expect(sitemap).toContain(`<loc>https://www.demakine.com.br/${slug}</loc>`);
      expect(sitemap).not.toContain(`/en/${slug}<`);
      const html = dist(slug);
      expect(html).toContain(h1);
      expect(html).toContain(`<link rel="canonical" href="https://www.demakine.com.br/${slug}"`);
      expect(html).not.toContain("CONFIRMAR");
    });
    test(`/${slug}: /en e /es redirecionam para o português`, () => {
      const rule = vercel.redirects.find((r) => r.source.startsWith("/:lang(en|es)/:slug("))!;
      expect(rule.source).toMatch(new RegExp(`[(|]${slug}[|)]`));
    });
  }

  test("o índice liga as páginas no ar: as outras 7 do lote 3 e as 3 do piloto", () => {
    const links = hrefs(dist("informacoes"));
    for (const [slug] of LOTE3.slice(1)) expect(links.has(`/${slug}`), slug).toBe(true);
    for (const slug of ["rosca-chupim", "elevador-de-canecas", "esteira-transportadora-para-granel"]) expect(links.has(`/${slug}`), slug).toBe(true);
  });

  test("rodapé ganhou o link Informações", () => {
    expect(SOLUTIONS.at(-1)).toEqual({ label: "Informações", to: "/informacoes" });
    expect(hrefs(dist("index")).has("/informacoes")).toBe(true);
  });

  test("manutenção chama o SAC, não o formulário de vendas", () => {
    const html = dist("manutencao-de-esteira-transportadora");
    expect(hrefs(html).has("/assistencia-tecnica#chamado")).toBe(true);
    expect(html).not.toContain('id="orcamento"');
    expect(html).toContain("Abrir chamado na assistência técnica");
    // só o formulário de novidades do rodapé, sem o de orçamento
    expect([...html.matchAll(/<form\b/g)]).toHaveLength(1);
    expect(dist("assistencia-tecnica")).toContain('id="chamado"');
  });

  test("as páginas antigas restauradas continuam no ar, sem redirecionamento para as novas", () => {
    for (const old of ["/rosca-transportadora-para-graos-milho-e-racao", "/esteiras-transportadoras-especiais", "/esteira-transportadora-de-aco-inox"]) {
      expect(ANTIGO_SET.has(old), old).toBe(true);
      expect(vercel.redirects.some((r) => r.source.replace(/\/+$/, "") === old)).toBe(false);
    }
  });
});

describe("lote 3: correia e caneca só para equipamento Demakine (resposta do comercial, 04/12)", () => {
  test("canecas: não promete reposição para elevador de outra marca", () => {
    const pagina = JSON.stringify(landingFor("/canecas-para-elevador"));
    expect(pagina).toContain("Não vendemos canecas para elevadores de outras marcas.");
    expect(pagina).not.toContain("As canecas são vendidas avulsas para reposição.");
    expect(landingFor("/canecas-para-elevador")?.description).toContain("reposição em elevadores Demakine");
  });

  test("correia: não vende correia avulsa para quem não tem esteira Demakine", () => {
    const pagina = JSON.stringify(landingFor("/correia-transportadora"));
    expect(pagina).toContain("Não vendemos correia para esteiras de outras marcas.");
    expect(pagina).toContain("**correia de reposição** para os equipamentos Demakine");
  });
});

describe("lote 3: links de entrada pedidos no PDF", () => {
  const ENTRADA: [de: string, para: string][] = [
    ["roscas-transportadoras", "/rosca-transportadora-para-graos"],
    ["esteira-transportadora-industrial", "/esteira-transportadora-inox"],
    ["projetos-especiais", "/esteira-transportadora-sob-medida"],
    ["assistencia-tecnica", "/manutencao-de-esteira-transportadora"],
    ["blog/10-dicas-para-manutencao-preventiva-de-esteiras-transportadoras", "/manutencao-de-esteira-transportadora"],
    ["produtos/rosca-transportadora", "/instalacao-de-esteira-transportadora"],
    ["produtos/esteira-transportadora-para-granel", "/instalacao-de-esteira-transportadora"],
    // frases que o piloto tinha deixado de fora até o lote 3
    ["rosca-chupim", "/rosca-transportadora-para-graos"],
    ["elevador-de-canecas", "/canecas-para-elevador"],
    ["elevador-de-canecas", "/instalacao-de-esteira-transportadora"],
    ["esteira-transportadora-para-granel", "/correia-transportadora"],
    ["esteira-transportadora-para-granel", "/esteira-transportadora-sob-medida"],
  ];
  for (const [de, para] of ENTRADA) {
    test(`/${de} aponta para ${para}`, () => {
      expect(hrefs(dist(de)).has(para)).toBe(true);
    });
  }
  test("em inglês, os posts não ganham link para página que só existe em português", () => {
    const en = "en/blog/10-dicas-para-manutencao-preventiva-de-esteiras-transportadoras";
    expect(hrefs(dist(en)).has("/manutencao-de-esteira-transportadora")).toBe(false);
  });
});

describe("lote 3: dimensionamento fica fora até a engenharia revisar a fórmula e o passo do helicoide", () => {
  test("sem página, sem sitemap e sem link apontando para ela", () => {
    expect(landingFor("/dimensionamento-de-rosca-transportadora")).toBeUndefined();
    expect(sitemap).not.toContain("dimensionamento-de-rosca-transportadora");
    const comLink = [...new Bun.Glob("**/*.html").scanSync("dist")].filter((f) =>
      readFileSync(join("dist", f), "utf8").includes('href="/dimensionamento-de-rosca-transportadora"'),
    );
    expect(comLink).toEqual([]);
  });
});
