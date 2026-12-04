/**
 * Páginas trazidas do site antigo, no mesmo endereço e com o mesmo texto, no layout atual.
 * Fora do menu, dentro do sitemap, ligadas entre si por assunto.
 */
import { use, useEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BtnPrimary, PageHero, Section } from "@/components/kit";
import { Seo } from "@/components/seo";
import { cachedAntigo, loadAntigo } from "@/lib/antigo";
import { ANTIGO_DUPLICADOS, antigoMinusculo, type Block } from "@/lib/antigo-types";
import index from "@/data/antigo/index.json";

type Page = (typeof index)[number];
type Img = Extract<Block, { t: "img" }>;
const RELATED = 6;
// páginas antigas que listavam produtos: ganham um caminho para o catálogo atual
const COM_CATALOGO = new Set(["/nossos-produtos", "/pagina-produtos", "/gallery/produtos"]);

function family(p: Page) {
  if (p.tipo !== "page") return p.tipo.replace("-category", "");
  if (/rosca|chupim|helicoid/.test(p.path)) return "rosca";
  if (/maquina|costura|linha-fio/.test(p.path)) return "costura";
  if (/esteira|transportador|elevador|calha|cartrans|peneira/.test(p.path)) return "esteira";
  return "empresa";
}
const EYEBROW: Record<string, string> = { gallery: "Galeria", event: "Eventos", "event-category": "Eventos" };

function Figure({ img }: { img: Img }) {
  return (
    <figure>
      <img src={img.src} alt={img.alt} width={img.w} height={img.h} loading="lazy" decoding="async" className="h-auto w-full rounded-xl" style={{ maxWidth: img.w }} />
      {img.cap && <figcaption className="mt-2 text-[13.5px] leading-snug text-dm-gray">{img.cap}</figcaption>}
    </figure>
  );
}

function content(blocks: Block[]) {
  const out: ReactNode[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]!;
    if (b.t === "img") {
      // fotos seguidas viram uma grade
      const group: Img[] = [b];
      while (blocks[i + 1]?.t === "img") group.push(blocks[++i] as Img);
      out.push(
        group.length === 1 ? (
          <div key={i} className="mt-8 max-w-xl">
            <Figure img={group[0]!} />
          </div>
        ) : (
          <div key={i} className="mt-8 grid grid-cols-2 items-start gap-4 md:grid-cols-3 lg:grid-cols-4">
            {group.map((img, n) => (
              <Figure key={n} img={img} />
            ))}
          </div>
        ),
      );
    } else if (b.t === "h2") {
      out.push(<h2 key={i} className="mt-12 max-w-3xl text-balance font-display text-[22px] font-extrabold text-dm-ink first:mt-0 md:text-[26px]">{b.text}</h2>);
    } else if (b.t === "h3") {
      out.push(<h3 key={i} className="mt-8 max-w-3xl font-display text-[18px] font-extrabold text-dm-ink first:mt-0">{b.text}</h3>);
    } else if (b.t === "p") {
      out.push(<p key={i} className="mt-4 max-w-3xl break-words text-[16.5px] leading-relaxed text-dm-ink first:mt-0">{b.text}</p>);
    } else if (b.t === "ul") {
      out.push(
        <ul key={i} className="mt-4 max-w-3xl list-disc space-y-1.5 pl-5 text-[16.5px] leading-relaxed text-dm-ink">
          {b.items.map((item, n) => (
            <li key={n} className="break-words">{item}</li>
          ))}
        </ul>,
      );
    } else if (b.t === "table") {
      const [head, ...rows] = b.rows;
      out.push(
        <div key={i} className="mt-6 max-w-3xl overflow-x-auto">
          <table className="w-full border-collapse text-left text-[15px] tabular-nums">
            <thead>
              <tr>{head!.map((c, n) => <th key={n} scope="col" className="border-b-2 border-dm-ink py-2 pr-4 font-bold">{c}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r}>{row.map((c, n) => <td key={n} className="border-b border-dm-line py-2 pr-4">{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (b.t === "link") {
      const internal = b.href.startsWith("/");
      out.push(
        <div key={i} className="mt-6">
          <BtnPrimary {...(internal ? { to: b.href } : { href: b.href, external: !b.href.startsWith("mailto:") })}>{b.text}</BtnPrimary>
        </div>,
      );
    } else if (b.t === "video") {
      out.push(
        <iframe
          key={i}
          src={`https://www.youtube-nocookie.com/embed/${b.id}`}
          title="Vídeo da Demakine no YouTube"
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="mt-8 aspect-video w-full max-w-3xl rounded-xl border-0"
        />,
      );
    }
  }
  return out;
}

export default function Antigo() {
  const [location] = useLocation();
  const page = index.find((p) => p.path === location);
  const blocks = cachedAntigo(location) ?? use(loadAntigo(location));
  // a rota casa sem diferenciar maiúscula; o arquivo não: troca pelo endereço certo, com os parâmetros
  useEffect(() => {
    const lower = antigoMinusculo(location);
    if (lower) window.location.replace(lower + window.location.search);
  }, [location]);
  if (!page) return null;
  // as seguintes do mesmo assunto, em roda: todas recebem link de alguma outra
  const group = index.filter((p) => family(p) === family(page));
  const at = group.indexOf(page);
  const related = [...group.slice(at + 1), ...group.slice(0, at)].slice(0, RELATED);
  const catalogo = COM_CATALOGO.has(page.path);

  return (
    <>
      <Seo title={page.title} description={page.description} path={page.path} canonicalPath={ANTIGO_DUPLICADOS[page.path]} crumb={page.h1} />
      <PageHero eyebrow={EYEBROW[page.tipo] ?? "Demakine"} title={page.h1} crumbs={[{ label: page.h1 }]} />
      {(blocks.length > 0 || catalogo) && (
        <Section>
          {content(blocks)}
          {catalogo && (
            <div className={blocks.length > 0 ? "mt-8" : undefined}>
              <BtnPrimary to="/produtos">Ver produtos</BtnPrimary>
            </div>
          )}
        </Section>
      )}
      <Section tone="surface">
        <h2 className="text-balance font-display text-[21px] font-extrabold text-dm-ink md:text-[25px]">Veja também</h2>
        <ul className="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((p) => (
            <li key={p.path} className="border-t border-dm-line">
              <Link href={p.path} className="block py-3.5 text-[15.5px] text-dm-gray hover:text-dm-blue">{p.h1}</Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
