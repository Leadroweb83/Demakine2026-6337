import { useState } from "react";
import { RedirectGate } from "@/components/redirect-gate";
import { Link, useParams } from "wouter";
import {
  AlertTriangle,
  Check,
  HelpCircle,
  Send,
  Minus,
  Phone,
  Printer,
  Wrench,
  X,
} from "lucide-react";
import { Seo } from "@/components/seo";
import { clipDescription, fitTitle } from "@/lib/seo-text";
import { Reveal } from "@/components/reveal";
import { LeadForm } from "@/components/lead-form";
import { Breadcrumb, BtnGhost, BtnPrimary, CtaBand, ProductCard, Section } from "@/components/kit";
import { CineBullets, CineRule, CineSection, CineTag, CineTitle } from "@/components/cine";
import { CompareToggle } from "@/components/compare";
import { Hotspots } from "@/components/tools/hotspots";
import { Spin360 } from "@/components/spin-360";
import { photoAlt } from "@/lib/product-photos";
import { ProductVideos } from "@/components/product-videos";
import { AntigoLinks } from "@/components/antigo-links";
import { videosFor } from "@/lib/product-videos";
import { ProductProcess } from "@/components/product-process";
import { processFor } from "@/lib/product-process";
import { maintenanceFor } from "@/lib/product-maintenance";
import { unpoweredContent } from "@/lib/product-unpowered";
import { ProductChecklist } from "@/components/product-checklist";
import { ProductTools } from "@/components/product-tools";
import { FaqAccordion } from "@/components/faq";
import { faqGroups, faqJsonLd } from "@/lib/faq";
import {
  hasMaterialFit,
  maintenancePlan,
  materialFit,
  materials,
  productExtras,
  type Fit,
} from "@/lib/product-content";
import { artigo, categoryName, getProduct, relatedProducts } from "@/lib/content";
import { quoteHref, site } from "@/lib/site";
import { VendorCta } from "@/components/vendor-cta";
import { CATEGORY_PAGE, PRICE_PAGE, categoryHref, isVendorPage, vendorMessage } from "@/lib/landing-links";
import { cn } from "@/lib/utils";
import { PageSections, type Block } from "@/lib/page-layout";
import { locale, localePath, tr } from "@/lib/i18n";
import { productCommerce } from "@/lib/product-schema";

function NotFound() {
  return (
    <RedirectGate>
      <Section>
        <h1 className="h2">Equipamento não encontrado</h1>
        <p className="mt-3 text-[16px] text-dm-gray">
          Esse item pode ter mudado de endereço. Veja o catálogo completo.
        </p>
        <div className="mt-6">
          <BtnPrimary to="/produtos">Ir para o catálogo</BtnPrimary>
        </div>
      </Section>
    </RedirectGate>
  );
}

/** Consumível e máquinas de terceiros: a manutenção segue o manual do fabricante. */
const NO_CHECKLIST = [
  "linha-fio-para-costura-de-sacaria",
  "maquina-de-costurar-sacos-gk-26",
  "maquina-de-costurar-sacos-siruba-aa-6",
];

export default function Produto() {
  const { slug } = useParams<{ slug: string }>();
  const product = getProduct(slug ?? "");
  const [active, setActive] = useState(0);

  if (!product) return <NotFound />;

  const images = product.images.length ? product.images : ["/img/site/hero.webp"];
  const current = images[Math.min(active, images.length - 1)];
  const related = relatedProducts(product, 4);
  // esconde colunas sem informação real (ex: "Definir" em todos os modelos)
  const specKeys = product.specKeys.filter((k) =>
    product.models.some((m) => {
      const v = (m.specs[k] ?? "").trim().toLowerCase();
      return v !== "" && v !== "definir" && v !== "-" && v !== "-";
    }),
  );
  // o que é igual em todos os modelos sai da tabela e vira um bloco só: a tabela fica com o que muda e cabe sem rolar
  const specVaries = (k: string) => new Set(product.models.map((m) => m.specs[k] ?? "-")).size > 1;
  const sharedSpecs = product.models.length > 1 ? specKeys.filter((k) => !specVaries(k)) : specKeys;
  const varyingSpecs = specKeys.filter((k) => !sharedSpecs.includes(k));
  const art = artigo(product.name);
  const pt = locale() === "pt";
  const produto = tr(product.name);
  // trilha Início › Produtos › [Categoria] › Produto (a página de categoria existe só em português)
  const categoryPage = pt ? CATEGORY_PAGE[product.category] : undefined;
  const categoryCrumbs = [
    { name: "Produtos", path: "/produtos" },
    ...(categoryPage ? [{ name: categoryName(product.category), path: categoryPage }] : []),
  ];
  const waMessage = pt ? `Olá! Quero um orçamento ${art.da} ${product.name}.` : tr("Olá! Quero um orçamento deste equipamento: {produto}.", { produto });
  const isBelt = product.category === "esteiras-transportadoras";
  // equipamento sem motor (roletes livres) troca os textos de esteira motorizada pelos dele
  const own = unpoweredContent(product.slug);
  const spin = images.length >= 4 && !own; // nos roletes as fotos são de modelos diferentes, não um giro do mesmo
  const extras = own?.extras ?? productExtras(product.category);
  const fit = materialFit(product.slug);
  const pageFaq = [...extras.faq, ...faqGroups[0].items.slice(0, 1), ...faqGroups[2].items.slice(0, 1)];
  const videos = videosFor(product.slug);
  const process = processFor(product.slug);
  const maintenance = own?.maintenance ?? maintenanceFor(product.slug);
  const showChecklist = !NO_CHECKLIST.includes(product.slug);

  // seções abaixo do topo: a ordem e o que aparece vêm do painel (Ordem das seções)
  const blocks: Record<string, Block> = {
    sobre: {
      render: (tone) => (
        <Section tone={tone}>
          <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
            <Reveal>
              <h2 className="h3">Sobre {art.a} {product.name}</h2>
              <div className="prose-dm mt-5 text-[16px] leading-relaxed text-dm-ink/80">
                {product.description.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </Reveal>

            {product.features.length > 0 && (
              <Reveal i={1}>
                <div className="rounded-2xl border border-dm-line bg-white p-6 md:p-7">
                  <h2 className="h3">Características técnicas</h2>
                  <ul className="mt-5 space-y-3">
                    {product.features.map((f) => (
                      <li key={f} className="flex gap-3 text-[15px] leading-relaxed text-dm-ink/80">
                        <Check className="mt-0.5 h-4.5 w-4.5 shrink-0 text-dm-blue" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            )}
          </div>
        </Section>
      ),
    },
    videos: {
      show: videos.length > 0,
      render: (tone) => <ProductVideos productName={product.name} videos={videos} tone={tone} />,
    },
    anatomia: {
      show: isBelt,
      render: () => (
        <CineSection>
          <div className="max-w-2xl">
            <CineTag>Anatomia do equipamento</CineTag>
            <CineTitle className="mt-5" small lines={own?.anatomyTitle ?? ["O que faz essa", "máquina durar", "turno cheio"]} />
            <CineRule className="mt-5" />
            <p className="mt-5 text-[16.5px] leading-relaxed text-white/70">
              Toque nos pontos da foto para ver o que está por trás de cada detalhe do projeto.
            </p>
          </div>

          <div className="mt-10">
            <Hotspots image={images[0]} alt={product.name} points={own?.hotspots} />
          </div>

          <CineBullets
            className="mt-10 grid gap-3 md:grid-cols-2"
            items={product.features.slice(0, 4)}
          />
        </CineSection>
      ),
    },
    modelos: {
      show: product.models.length > 0 && specKeys.length > 0,
      render: (tone) => (
        <Section tone={tone}>
          <Reveal>
            <p className="eyebrow text-dm-blue">Especificações</p>
            <h2 className="h2 mt-3">Compare os {product.models.length} modelos</h2>
            <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-dm-gray">
              {own ? own.specNote : (
                <>
                  Valores de referência de fábrica. Comprimento, largura de correia e motorização podem
                  ser ajustados conforme o projeto.
                </>
              )}
            </p>
          </Reveal>

          <Reveal i={1} className="mt-8">
            {sharedSpecs.length > 0 && (
              <div className={cn("rounded-2xl border border-dm-line p-5 md:p-6", tone === "surface" ? "bg-white" : "bg-dm-surface")}>
                <p className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-dm-gray">
                  {product.models.length > 1 ? "Igual em todos os modelos" : product.models[0].model}
                </p>
                <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
                  {sharedSpecs.map((k) => (
                    <div key={k}>
                      <dt className="text-[13px] text-dm-gray">{k}</dt>
                      <dd className="mt-0.5 text-[16px] font-semibold tabular-nums text-dm-ink">{product.models[0].specs[k] ?? "-"}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {varyingSpecs.length > 0 && (
              <>
                {/* computador: tabela só com o que muda entre os modelos */}
                <div className="mt-4 hidden overflow-hidden rounded-2xl border border-dm-line lg:block">
                  <table className="spec-table">
                    <thead>
                      <tr>
                        <th>Modelo</th>
                        {varyingSpecs.map((k) => (
                          <th key={k}>{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {product.models.map((m) => (
                        <tr key={m.model}>
                          <th scope="row" className="font-bold text-dm-blue">
                            {m.model}
                          </th>
                          {varyingSpecs.map((k) => (
                            <td key={k} className="text-dm-ink/80">
                              {m.specs[k] ?? "-"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* celular e tablet: um cartão por modelo, sem arrastar para o lado */}
                <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:hidden">
                  {product.models.map((m) => (
                    <li key={m.model} className="rounded-2xl border border-dm-line bg-white p-4">
                      <p className="text-[17px] font-bold text-dm-blue">{m.model}</p>
                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                        {varyingSpecs.map((k) => (
                          <div key={k}>
                            <dt className="text-[12.5px] text-dm-gray">{k}</dt>
                            <dd className="mt-0.5 text-[15px] font-semibold tabular-nums text-dm-ink">{m.specs[k] ?? "-"}</dd>
                          </div>
                        ))}
                      </dl>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Reveal>
        </Section>
      ),
    },
    material: {
      show: !!process || hasMaterialFit(product.slug),
      render: (tone) => (
        process ? (
          <ProductProcess process={process} tone={tone} />
        ) : (
          <Section tone={tone}>
            <Reveal>
              <p className="eyebrow text-dm-blue">Compatibilidade</p>
              <h2 className="h2 mt-3">Para qual material esse equipamento serve</h2>
              <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-dm-gray">
                Guia rápido pelo tipo de carga. "Sob consulta" não é não: significa que dá para atender
                com ajuste de correia, perfil, vedação ou material da estrutura, e por isso a gente
                precisa conhecer o seu produto antes de indicar.
              </p>
            </Reveal>

            <Reveal i={1} className="mt-8">
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {materials.map((m) => {
                  const v = fit[m] as Fit;
                  const meta = {
                    sim: {
                      Icon: Check,
                      label: "Indicado",
                      box: "border-dm-green/35 bg-dm-green-soft/50",
                      chip: "bg-dm-green text-white",
                    },
                    consulta: {
                      Icon: Minus,
                      label: "Sob consulta",
                      box: "border-dm-line bg-white",
                      chip: "bg-dm-blue-soft text-dm-blue",
                    },
                    nao: {
                      Icon: X,
                      label: "Não indicado",
                      box: "border-dm-line bg-dm-surface",
                      chip: "bg-dm-ink/10 text-dm-ink/55",
                    },
                  }[v];
                  return (
                    <li
                      key={m}
                      className={cn(
                        "flex items-center justify-between gap-4 rounded-2xl border px-5 py-4",
                        meta.box,
                      )}
                    >
                      <span className="text-[15.5px] font-bold text-dm-ink">{m}</span>
                      <span
                        className={cn(
                          "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold uppercase tracking-wide",
                          meta.chip,
                        )}
                      >
                        <meta.Icon className="h-3.5 w-3.5" />
                        {meta.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 text-[14px] text-dm-gray">
                Seu material não está na lista? Descreva no WhatsApp que a gente diz na hora se essa
                linha atende ou qual equipamento é o certo.
              </p>
            </Reveal>
          </Section>
        )
      ),
    },
    erros: {
      render: (tone) => (
        <Section tone={tone}>
          <Reveal>
            <p className="eyebrow text-dm-red">Antes de comprar</p>
            <h2 className="h2 mt-3">3 erros que custam caro nessa escolha</h2>
            <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-dm-gray">
              São os desencontros que mais vemos em máquina comprada às pressas. Custa pouco conferir
              antes e caro consertar depois.
            </p>
          </Reveal>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {extras.mistakes.map((m, idx) => (
              <Reveal key={m.title} i={idx} className="h-full">
                <div className="h-full rounded-2xl border border-dm-line bg-white p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-dm-red/10 text-dm-red">
                    <AlertTriangle className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-[16.5px] leading-snug font-bold text-dm-ink">{m.title}</h3>
                  <p className="mt-2.5 text-[14.5px] leading-relaxed text-dm-gray">{m.text}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal i={3} className="mt-7">
            <BtnPrimary to={quoteHref({ produto: product.name, mensagem: pt ? `Olá! Quero conferir se ${art.a} ${product.name} é a escolha certa para a minha operação.` : tr("Olá! Quero conferir se este equipamento é a escolha certa para a minha operação: {produto}.", { produto }) })} className="gap-2">
              Conferir minha escolha com um especialista
            </BtnPrimary>
          </Reveal>
        </Section>
      ),
    },
    instalacao: {
      render: (tone) => (
        <Section tone={tone}>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
            <Reveal>
              <p className="eyebrow text-dm-blue">Ficha de instalação</p>
              <h2 className="h2 mt-3">O que deixar pronto antes da máquina chegar</h2>
              <p className="mt-4 text-[16.5px] leading-relaxed text-dm-gray">
                Quando o local está preparado, a máquina entra em operação no mesmo dia da chegada.
                Essa é a lista que passamos para o cliente no fechamento do pedido.
              </p>
              <div className="mt-6">
                <BtnPrimary
                  to={quoteHref({ produto: product.name, mensagem: pt ? `Olá! Quero conferir a preparação do local para instalar ${art.a} ${product.name}.` : tr("Olá! Quero conferir a preparação do local para instalar este equipamento: {produto}.", { produto }) })}
                  className="gap-2"
                >
                  Tirar dúvida de instalação
                </BtnPrimary>
              </div>
              {pt && (
                <p className="mt-5 text-[14.5px] font-semibold">
                  <Link href="/instalacao-de-esteira-transportadora" className="text-dm-blue hover:underline">
                    Ver o guia completo de instalação
                  </Link>
                </p>
              )}
            </Reveal>

            <Reveal i={1}>
              <ol className="space-y-3">
                {extras.install.map((it, idx) => (
                  <li
                    key={it.title}
                    className="flex gap-4 rounded-2xl border border-dm-line bg-white p-5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-dm-blue text-[15px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[16px] font-bold text-dm-ink">{it.title}</span>
                      <span className="mt-1.5 block text-[14.5px] leading-relaxed text-dm-gray">
                        {it.text}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </Section>
      ),
    },
    pecas: {
      render: (tone) => (
        <Section tone={tone}>
          <Reveal>
            <p className="eyebrow text-dm-blue">Pós-venda</p>
            <h2 className="h2 mt-3">Peças de reposição e consumíveis</h2>
            <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-dm-gray">
              Itens de desgaste que a gente fornece para essa linha. Ter as peças críticas em estoque
              antes da safra é o que separa uma parada de horas de uma parada de dias.
            </p>
          </Reveal>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {extras.parts.map((pt, idx) => (
              <Reveal key={pt.title} i={idx % 3} className="h-full">
                <div className="flex h-full gap-4 rounded-2xl border border-dm-line bg-white p-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-dm-blue-soft text-dm-blue">
                    <Wrench className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[16px] font-bold text-dm-ink">{pt.title}</span>
                    <span className="mt-1 block text-[14px] leading-relaxed text-dm-gray">
                      {pt.text}
                    </span>
                  </span>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal i={3} className="mt-8">
            <div className="flex flex-col items-start gap-5 rounded-2xl border border-dm-line bg-white p-6 md:flex-row md:items-center md:justify-between md:p-7">
              <div>
                <p className="text-[17px] font-bold text-dm-ink">Precisa de uma peça agora?</p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-dm-gray">
                  Informe o equipamento e, se tiver, a foto da peça. A cotação sai direto com a
                  assistência técnica.
                </p>
              </div>
              <BtnPrimary
                to={quoteHref({ produto: product.name, mensagem: pt ? `Olá! Preciso de orçamento de peça de reposição ${art.para} ${product.name}.` : tr("Olá! Preciso de orçamento de peça de reposição para este equipamento: {produto}.", { produto }) })}
                className="shrink-0 gap-2"
              >
                <Send className="h-4 w-4" />
                Orçamento de peça
              </BtnPrimary>
            </div>
          </Reveal>
        </Section>
      ),
    },
    checklist: {
      show: showChecklist,
      render: (tone) => (
        <Section tone={tone}>
          <Reveal>
            <p className="eyebrow text-dm-blue">Checklist de manutenção</p>
            <h2 className="h2 mt-3">
              Checklist {art.da} {product.name}
            </h2>
            <p className="mt-4 max-w-2xl text-[16.5px] leading-relaxed text-dm-gray">
              {maintenance
                ? maintenance.intro
                : "A maior parte das paradas que atendemos poderia ter sido vista antes, em uma volta rápida na máquina. Esse é o roteiro que recomendamos para a sua equipe."}
            </p>
          </Reveal>

          <ProductChecklist groups={maintenance?.plan ?? maintenancePlan} />

          {maintenance && (
            <Reveal className="mt-5">
              <div className="rounded-2xl border border-dm-red/20 bg-dm-red/[0.04] p-6">
                <h3 className="flex items-center gap-2 text-[16px] font-bold text-dm-ink">
                  <AlertTriangle className="h-4.5 w-4.5 text-dm-red" />
                  Sempre
                </h3>
                <ul className="mt-3 grid gap-2.5 md:grid-cols-2">
                  {maintenance.always.map((t) => (
                    <li key={t} className="flex gap-3 text-[14.5px] leading-relaxed text-dm-ink/80">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-dm-red" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          )}

          <Reveal i={3} className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            {(!own || maintenance?.checklistPdf) && (
              <BtnGhost
                href={maintenance?.checklistPdf ?? "/downloads/checklist-manutencao-demakine.pdf"}
                external
                className="gap-2"
              >
                <Printer className="h-4 w-4" />
                Baixar checklist em PDF para pendurar na fábrica
              </BtnGhost>
            )}
            {maintenance?.source && (
              <span className="text-[13px] text-dm-gray">Fonte: {maintenance.source}</span>
            )}
          </Reveal>
        </Section>
      ),
    },
    ferramentas: {
      show: !own, // configurador, dimensionador e retorno são calculados para esteira com correia e motor
      render: (tone) => <ProductTools slug={product.slug} category={product.category} tone={tone} />,
    },
    faq: {
      render: (tone) => (
        <Section tone={tone}>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
            <Reveal>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-dm-blue-soft text-dm-blue">
                <HelpCircle className="h-6 w-6" />
              </span>
              <h2 className="h2 mt-5">Perguntas frequentes</h2>
              <p className="mt-4 text-[16.5px] leading-relaxed text-dm-gray">
                O que mais perguntam sobre essa linha de equipamento.
              </p>
              <Link
                href="/faq"
                className="mt-5 inline-block text-[15px] font-bold text-dm-blue hover:underline"
              >
                Ver todas as perguntas frequentes →
              </Link>
            </Reveal>
            <Reveal i={1}>
              <FaqAccordion items={pageFaq} openFirst />
            </Reveal>
          </div>
        </Section>
      ),
    },
    orcamento: {
      render: (tone) => (
        <Section tone={tone}>
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <Reveal>
              <p className="eyebrow text-dm-blue">Orçamento</p>
              <h2 className="h2 mt-3">Peça uma proposta {art.para} {product.name}</h2>
              <p className="mt-4 text-[16.5px] leading-relaxed text-dm-gray">
                {own ? own.quoteText : (
                  <>
                    Para acelerar, informe: material transportado, comprimento necessário, altura de
                    descarga e capacidade desejada. Se tiver fotos do local, melhor ainda: mande no
                    WhatsApp.
                  </>
                )}
              </p>
              {pt && PRICE_PAGE[product.category] && (
                <p className="mt-3 text-[15px] text-dm-gray">
                  Quer entender o que forma o valor?{" "}
                  <Link href={PRICE_PAGE[product.category]!.to} className="font-semibold text-dm-blue hover:underline">
                    {PRICE_PAGE[product.category]!.label}
                  </Link>
                  .
                </p>
              )}
              <ul className="mt-6 space-y-2.5 text-[15px] text-dm-ink/80">
                {[
                  "Projeto dimensionado para a sua operação",
                  "Fabricação própria em Limeira/SP",
                  "Entrega em todo o Brasil",
                  "Assistência técnica e peças de reposição",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <Check className="mt-0.5 h-4.5 w-4.5 shrink-0 text-dm-blue" />
                    {t}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal i={1}>
              <LeadForm source={`produto:${product.slug}`} product={product.name} />
            </Reveal>
          </div>
        </Section>
      ),
    },
    relacionados: {
      render: (tone) => (
        <Section tone={tone}>
          <h2 className="h2">Equipamentos relacionados</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p, idx) => (
              <ProductCard key={p.slug} product={p} i={idx % 4} />
            ))}
          </div>
          <AntigoLinks path={`/produtos/${product.slug}`} />
        </Section>
      ),
    },
    cta: { render: () => <CtaBand waMessage={waMessage} /> },
  };

  return (
    <>
      <Seo
        title={product.seoTitle ?? fitTitle(product.name, [" | Demakine"])}
        description={product.seoDesc ?? clipDescription(product.summary)}
        path={`/produtos/${product.slug}`}
        image={images[0]}
        type="product"
        parents={categoryCrumbs}
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            description: product.summary,
            // todas as fotos do produto (o Google mostra mais de uma no resultado de imagens)
            image: images.map((src) => `${site.url}${src}`),
            category: categoryName(product.category),
            brand: { "@type": "Brand", name: "Demakine" },
            manufacturer: { "@type": "Organization", name: site.legal },
            ...productCommerce(product.slug, `${site.url}${localePath(`/produtos/${product.slug}`)}`),
          },
          faqJsonLd(pageFaq),
        ]}
      />

      <div className="border-b border-dm-line bg-white">
        <div className="dm-container py-3.5">
          <Breadcrumb
            items={[...categoryCrumbs.map((c) => ({ label: c.name, to: c.path })), { label: product.name }]}
          />
        </div>
      </div>

      {/* --------------------------------------------------------------- topo */}
      <section className="bg-white py-10 md:py-14">
        <div className="dm-container grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          {/* galeria */}
          <div className="min-w-0">
            {spin ? (
              <Spin360
                images={images}
                alts={images.map((src, i) => photoAlt(product, src, i))}
                index={active}
                onIndexChange={setActive}
              />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-dm-line bg-white">
                <img
                  src={current}
                  alt={photoAlt(product, current, Math.min(active, images.length - 1))}
                  className="aspect-[4/3] w-full object-contain p-2"
                />
              </div>
            )}
            {spin && (
              <p className="mt-3 text-[13px] text-dm-gray">
                Fotos reais de fábrica em sequência: passe o mouse sobre a imagem (ou arraste no
                celular) para ver o equipamento por todos os ângulos.
              </p>
            )}
            {images.length > 1 && (
              <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActive(idx)}
                    aria-label={tr("Foto {n} de {produto}", { n: idx + 1, produto })}
                    className={cn(
                      "h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors md:h-20 md:w-28",
                      idx === active ? "border-dm-blue" : "border-transparent opacity-70 hover:opacity-100",
                    )}
                  >
                    <img src={img} alt={photoAlt(product, img, idx)} loading="lazy" className="h-full w-full bg-white object-contain p-1" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* info */}
          <div className="min-w-0">
            <Link
              href={categoryHref(product.category)}
              className="eyebrow text-dm-blue hover:underline"
            >
              {categoryName(product.category)}
            </Link>
            <h1 className="h2 mt-3">{product.name}</h1>
            <p className="mt-4 text-[16.5px] leading-relaxed text-dm-gray">{product.summary}</p>

            {product.applications.length > 0 && (
              <div className="mt-6">
                <p className="eyebrow text-dm-ink/60">Aplicações</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.applications.map((a) => (
                    <span
                      key={a}
                      className="rounded-full border border-dm-line bg-dm-surface px-3.5 py-1.5 text-[13px] font-semibold text-dm-ink/75"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {product.models.length > 0 && (
              <p className="mt-6 rounded-xl border border-dm-line bg-dm-blue-soft/60 px-4 py-3 text-[14.5px] text-dm-ink/80">
                <strong className="font-bold">{product.models.length} modelos</strong> disponíveis em
                linha, e adaptações sob medida quando o seu layout pede.
              </p>
            )}

            {isVendorPage(`/produtos/${product.slug}`) ? (
              <VendorCta
                waMessage={tr(vendorMessage(`/produtos/${product.slug}`)!)}
                location="produto-roletes"
                product={product.name}
                className="mt-7"
              />
            ) : (
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <BtnPrimary to={quoteHref({ produto: product.name, mensagem: waMessage })} className="gap-2">
                  <Send className="h-4 w-4" />
                  Pedir orçamento
                </BtnPrimary>
                <BtnGhost href={site.phoneHref} className="gap-2">
                  <Phone className="h-4 w-4" />
                  {site.phone}
                </BtnGhost>
              </div>
            )}

            <div className="mt-4">
              <CompareToggle slug={product.slug} label="Comparar com outro modelo" />
            </div>
          </div>
        </div>
      </section>

      <PageSections page="produto" blocks={blocks} />
    </>
  );
}
