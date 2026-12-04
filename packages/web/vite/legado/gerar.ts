/**
 * Gera os dados das páginas do site antigo a partir do export (paginas.json + html/ + arquivos/).
 * Uso: bun vite/legado/gerar.ts <pasta do export>
 * Escreve src/web/data/antigo/<caminho>.json (um por página) e index.json.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { decode, extract } from "./extract";

/** Endereços que já existem no site novo (ficam com a versão nova) e os dois sem conteúdo. */
const FORA = new Set([
  "/", "/a-empresa", "/blog", "/contato", "/esteiras-transportadoras", "/politica-de-privacidade", "/projetos-especiais",
  "/blog/10-dicas-para-manutencao-preventiva-de-esteiras-transportadoras",
  "/blog/como-escolher-a-esteira-transportadora-ideal-para-a-sua-empresa",
  "/blog/demakine-na-5a-edicao-da-batatec", "/blog/demakine-na-agrishow-2024", "/blog/demakine-na-agrishow-2025",
  "/blog/demakine-na-agrishow-2026", "/blog/demakine-na-agrobrasilia-2026",
  "/blog/guia-completo-sobre-esteiras-transportadoras", "/blog/guia-completo-sobre-roscas-transportadoras",
  "/evercompare",
  // ganharam texto próprio em content/landing (piloto do lote 4)
  "/rosca-chupim", "/elevador-de-canecas", "/esteira-transportadora-para-granel",
]);

const root = process.argv[2];
if (!root) throw new Error("uso: bun vite/legado/gerar.ts <pasta do export>");
const OUT = path.resolve(import.meta.dir, "../../src/web/data/antigo");

// título e descrição reescritos para a busca; o resto vem do site antigo
const SEO: Record<string, { title?: string; description?: string }> = await Bun.file(path.join(import.meta.dir, "seo.json")).json();

type Old = { path: string; tipo: string; title: string; description: string; h1: string; arquivo: string };
const pages = (await Bun.file(path.join(root, "paginas.json")).json()) as Old[];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const index = [];
for (const p of pages) {
  const url = p.path.replace(/\/+$/, "") || "/";
  if (FORA.has(url) || p.tipo === "metform-form") continue;
  const title = decode(p.title).trim();
  const h1 = decode(p.h1 ?? "").trim() || title.replace(/\s*[-|–]\s*Demakine$/i, "");
  const blocks = extract(await Bun.file(path.join(root, p.arquivo)).text(), h1);
  // quem procura vaga vai para o formulário de currículo, não para o de orçamento
  if (url === "/trabalhe-conosco")
    for (const b of blocks) if (b.t === "link" && b.href === "/contato") Object.assign(b, { text: "Ver vagas abertas", href: "/vagas" });
  for (const b of blocks) {
    if (b.t !== "img") continue;
    // a altura segue o arquivo: medida errada no HTML antigo faz a página pular quando a foto carrega
    const meta = await sharp(path.join(root, "arquivos", decodeURIComponent(b.src))).metadata();
    const turned = (meta.orientation ?? 1) >= 5;
    const [w, h] = turned ? [meta.height ?? 0, meta.width ?? 0] : [meta.width ?? 0, meta.height ?? 0];
    if (b.w && b.h && Math.abs(b.w / b.h / (w / h) - 1) <= 0.02) continue;
    b.w ||= w;
    b.h = Math.round((b.w * h) / w);
  }
  await writeFile(path.join(OUT, `${url.slice(1).replaceAll("/", "__")}.json`), `${JSON.stringify(blocks)}\n`);
  index.push({ path: url, tipo: p.tipo, title, description: decode(p.description).trim(), h1, ...SEO[url] });
}
await writeFile(path.join(OUT, "index.json"), `${JSON.stringify(index, null, 1)}\n`);
await writeFile(
  path.resolve(import.meta.dir, "../../src/web/lib/antigo-paths.ts"),
  `/** Endereços do site antigo que voltaram como páginas próprias. Gerado por vite/legado/gerar.ts. */\nexport const ANTIGO_PATHS = ${JSON.stringify(index.map((p) => p.path), null, 2)};\n\nexport const ANTIGO_SET: ReadonlySet<string> = new Set(ANTIGO_PATHS);\n`,
);
console.log("páginas geradas:", index.length);
