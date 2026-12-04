/**
 * Transforma o HTML exportado do site antigo (WordPress + Elementor) em blocos tipados, que a página
 * nova desenha no layout atual. Nenhum HTML antigo chega à tela: só texto, imagem, link e vídeo.
 * Menu, rodapé, estilos, scripts e formulários ficam de fora.
 */
import type { Block } from "../../src/web/lib/antigo-types";

export type { Block };

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", copy: "©", reg: "®", deg: "°", ordm: "º", ordf: "ª",
};
export const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e: string) => {
    if (e[0] !== "#") return ENTITIES[e.toLowerCase()] ?? all;
    return String.fromCodePoint(e[1]?.toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  });
const clean = (s: string) => decode(s).replace(/\s+/g, " ").trim();

/** Link do próprio site vira caminho relativo, sem barra no fim. */
function localHref(href: string) {
  // âncora do formulário que existia na própria página antiga
  if (href === "#contato") return CONTACT.href;
  const own = href.replace(/^https?:\/\/(antigo\.|www\.)?demakine\.com\.br/i, "");
  if (own === href && !href.startsWith("/")) return href;
  // o site antigo aceitava /produtos-e-servicos/<página> e levava para a página; o clique aqui precisa ir direto
  const path = (own.replace(/\/+(?=$|\?|#)/, "") || "/").replace(/^\/produtos-e-servicos(?=\/.)/, "");
  return path === "/beneficiamento-e-classificacao" ? "/projetos-especiais" : path;
}

const CONTACT = { t: "link", text: "Entrar em contato", href: "/contato" } as const;
/** Marca do começo do rodapé, que o Elementor repete dentro de cada página. */
const FOOTER = /^(Redes Sociais|© \d{4} Demakine.*)$/i;

export function extract(html: string, title: string): Block[] {
  const elementor = html.includes('data-elementor-type="wp-page"');
  const sections: Block[][] = [[]];
  let inside = elementor ? 0 : 1;
  let skip = 0;
  let counter = 0;
  let buffer = "";
  const kinds: ("h2" | "h3" | "p" | "li" | "button" | "cap")[] = [];
  let href = "";
  let row: string[] | null = null;
  let table: string[][] | null = null;

  const active = () => inside > 0 && skip === 0;
  const push = (b: Block) => sections[sections.length - 1]!.push(b);
  function flush() {
    const text = clean(buffer);
    buffer = "";
    if (!text) return;
    const kind = kinds[kinds.length - 1] ?? "p";
    const out = sections[sections.length - 1]!;
    const last = out[out.length - 1];
    if (kind === "button") {
      if (href && href !== "#") push({ t: "link", text, href: localHref(href) });
    } else if (kind === "li") {
      if (last?.t === "ul") last.items.push(text);
      else push({ t: "ul", items: [text] });
    } else if (kind === "cap" && last?.t === "img") {
      last.cap = text;
      last.alt ||= text;
    } else push({ t: kind === "cap" ? "p" : kind, text });
  }
  /** Abre um bloco: fecha o texto anterior e, no fim da tag, o texto dele. */
  function block(el: HTMLRewriterTypes.Element, kind?: (typeof kinds)[number]) {
    if (!active() || counter || table) return;
    flush();
    if (kind) kinds.push(kind);
    el.onEndTag(() => {
      flush();
      if (kind) kinds.pop();
    });
  }

  /** Dentro de tabela, blocos internos não quebram o texto da célula. */
  const cell = (el: HTMLRewriterTypes.Element) => {
    if (!row) return;
    buffer = "";
    el.onEndTag(() => {
      row?.push(clean(buffer));
      buffer = "";
    });
  };

  const rw = new HTMLRewriter();
  if (elementor) {
    rw.on('[data-elementor-type="wp-page"]', {
      element(el) {
        inside++;
        el.onEndTag(() => {
          flush();
          inside--;
        });
      },
    }).on('[data-elementor-type="wp-page"] > div', {
      element() {
        flush();
        sections.push([]);
      },
    });
  } else {
    rw.on("header, footer", {
      element(el) {
        skip++;
        el.onEndTag(() => void skip--);
      },
    });
  }
  rw.on("table", {
    element(el) {
      if (!active()) return;
      flush();
      table = [];
      el.onEndTag(() => {
        if (table?.length) push({ t: "table", rows: table });
        table = null;
        buffer = "";
      });
    },
  })
    .on("tr", {
      element(el) {
        if (!active() || !table) return;
        row = [];
        el.onEndTag(() => {
          if (row?.some(Boolean)) table?.push(row);
          row = null;
        });
      },
    })
    .on("td, th", { element: cell })
    .on("style, script, noscript, nav, form, svg, title", {
    element(el) {
      skip++;
      el.onEndTag(() => void skip--);
    },
  })
    .on('[data-widget_type="html.default"]', {
      element(el) {
        // no site antigo, os blocos de HTML solto são os formulários do RD Station
        if (!active()) return;
        flush();
        push({ ...CONTACT });
        skip++;
        el.onEndTag(() => void skip--);
      },
    })
    .on('[data-widget_type="video.default"]', {
      element(el) {
        if (!active()) return;
        flush();
        const id = decode(el.getAttribute("data-settings") ?? "").replace(/\\\//g, "/").match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1];
        if (id) push({ t: "video", id });
      },
    })
    .on('[data-widget_type="counter.default"]', {
      element(el) {
        if (!active()) return;
        flush();
        counter++;
        el.onEndTag(() => {
          counter--;
          flush();
        });
      },
    })
    .on("[data-to-value]", {
      element(el) {
        if (!active()) return;
        buffer += `${el.getAttribute("data-to-value")} `;
        skip++;
        el.onEndTag(() => void skip--);
      },
    })
    .on("div, p, ul, ol, figure, section", { element: (el) => block(el) })
    .on("h1, h2", { element: (el) => block(el, "h2") })
    .on("h3, h4, h5, h6", { element: (el) => block(el, "h3") })
    .on("li", { element: (el) => block(el, "li") })
    .on("figcaption, .wp-caption-text", { element: (el) => block(el, "cap") })
    .on("a.elementor-button", {
      element(el) {
        if (active()) href = decode(el.getAttribute("href") ?? "");
        block(el, "button");
      },
    })
    .on("br", {
      element() {
        if (active()) buffer += " ";
      },
    })
    .on("img", {
      element(el) {
        if (!active()) return;
        const raw = el.getAttribute("data-src") || el.getAttribute("src") || "";
        const src = raw.match(/\/wp-content\/uploads\/[^?#]+/)?.[0];
        if (!src || src.includes("/elementor/thumbs/Logo-Demakine")) return;
        flush();
        push({
          t: "img",
          src,
          alt: clean(el.getAttribute("alt") ?? "") || (elementor ? "" : title),
          w: Number(el.getAttribute("width")) || 0,
          h: Number(el.getAttribute("height")) || 0,
        });
      },
    })
    .onDocument({
      text(chunk) {
        // fora do Elementor (galerias e eventos do tema), só a descrição do evento tem texto próprio
        if (active() && elementor) buffer += chunk.text;
      },
    });
  rw.transform(html);
  flush();

  const end = sections.findIndex((s) => s.some((b) => "text" in b && FOOTER.test(b.text)));
  const blocks = (end < 0 ? sections : sections.slice(0, end)).flat();
  // o H1 vem do índice; não repetir como subtítulo
  const first = blocks.findIndex((b) => b.t === "h2" && b.text.toLowerCase() === title.toLowerCase());
  if (first >= 0) blocks.splice(first, 1);
  // o antigo repetia a foto (versão de celular, miniatura de carrossel); SVG é selo e pode repetir
  const seen = new Set<string>();
  return blocks.filter((b) => {
    if (b.t !== "img" || b.src.endsWith(".svg")) return true;
    const name = b.src.slice(b.src.lastIndexOf("/") + 1).replace(/-\d+x\d+(?=\.\w+$)/, "");
    return !seen.has(name) && Boolean(seen.add(name));
  });
}
