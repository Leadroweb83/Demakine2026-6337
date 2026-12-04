/**
 * Páginas dos endereços do site antigo que não tinham equivalente: fora do menu, dentro do sitemap,
 * ligadas entre si por assunto. O texto de cada idioma vem pronto de data/arquivo.json.
 */
import { Link, useLocation } from "wouter";
import { BtnGhost, BtnPrimary, PageHero, Section } from "@/components/kit";
import { Seo } from "@/components/seo";
import { locale } from "@/lib/i18n";
import data from "@/data/arquivo.json";

const RELATED = 6;

export default function Arquivo() {
  const [location] = useLocation();
  const lang = locale();
  const page = data.pages.find((p) => `/${p.slug}` === location);
  if (!page) return null;
  const { name, body } = page[lang];
  const common = data.common[lang];
  // título e descrição próprios só existem em português; sem eles vale o nome e a frase comum
  const seo = page[lang] as { title?: string; meta?: string };
  const title = seo.title ?? `${name} - Demakine`;
  const description = seo.meta ?? common.meta;
  // as seguintes do mesmo assunto, em roda: todas recebem link de alguma outra
  const group = data.pages.filter((p) => p.group === page.group);
  const at = group.indexOf(page);
  const related = [...group.slice(at + 1), ...group.slice(0, at)].slice(0, RELATED);

  return (
    <>
      <Seo title={title} description={description} path={`/${page.slug}`} crumb={name} />
      <PageHero eyebrow={common.eyebrow} title={name} text={common.meta} crumbs={[{ label: name }]} />
      <Section>
        <div className="max-w-3xl">
          <p className="text-[17px] leading-relaxed text-dm-ink">{body}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <BtnPrimary to="/produtos">{common.products}</BtnPrimary>
            <BtnGhost to="/a-empresa">{common.company}</BtnGhost>
          </div>
        </div>
        <figure className="mt-12">
          <img
            src="/img/trajetoria/2025.webp"
            alt={common.imageAlt}
            width={1600}
            height={1066}
            loading="lazy"
            decoding="async"
            className="aspect-[3/2] w-full rounded-2xl object-cover md:aspect-[21/9]"
          />
          <figcaption className="mt-4 max-w-3xl text-[15.5px] leading-relaxed text-dm-gray">{common.factory}</figcaption>
        </figure>
      </Section>
      <Section tone="surface">
        <h2 className="text-balance font-display text-[21px] font-extrabold text-dm-ink md:text-[25px]">{common.related}</h2>
        <ul className="mt-5 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((p) => (
            <li key={p.slug} className="border-t border-dm-line">
              <Link href={`/${p.slug}`} className="block py-3.5 text-[15.5px] text-dm-gray hover:text-dm-blue">
                {p[lang].name}
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
