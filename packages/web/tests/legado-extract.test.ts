import { describe, expect, test } from "bun:test";
import { extract } from "../vite/legado/extract";

const page = (body: string) => `<html><body>
<div data-elementor-type="wp-post" data-elementor-id="7795"><h2>Menu do topo</h2></div>
<div data-elementor-type="wp-page" data-elementor-id="1">${body}
<div class="top"><div data-widget_type="image.default"><img src="/wp-content/uploads/logo-rodape.png"></div><h2>Redes Sociais</h2></div>
<div class="top"><p>© 2025 Demakine. Todos os direitos reservados.</p></div>
</div></body></html>`;
const top = (inner: string) => `<div class="top">${inner}</div>`;

describe("extrator das páginas antigas", () => {
  test("mantém a ordem e junta o texto partido por negrito e quebra de linha", () => {
    const html = page(top(`<h1>Título</h1><h2>Por que <strong>investir</strong></h2><div data-widget_type="text-editor.default"><p>A\n<strong>esteira</strong>\né boa.</p>Texto solto &amp; direto</div><ul><li>um</li><li>dois</li></ul>`));
    expect(extract(html, "Título")).toEqual([
      { t: "h2", text: "Por que investir" },
      { t: "p", text: "A esteira é boa." },
      { t: "p", text: "Texto solto & direto" },
      { t: "ul", items: ["um", "dois"] },
    ]);
  });

  test("deixa de fora menu do WordPress, rodapé, estilo, script e svg", () => {
    const html = page(top(`<style>.x{}</style><script>var a</script><nav>Home</nav><svg><title>ícone</title></svg><p>Conteúdo</p>`));
    expect(extract(html, "")).toEqual([{ t: "p", text: "Conteúdo" }]);
  });

  test("imagem, botão para o próprio site e vídeo", () => {
    const html = page(
      top(`<img src="data:x" data-src="https://antigo.demakine.com.br/wp-content/uploads/2024/04/a-300x200.png" alt="Esteira A" width="300" height="200">
<a class="elementor-button" href="https://antigo.demakine.com.br/contato/">Entrar em contato</a>
<div data-settings="{&quot;youtube_url&quot;:&quot;https:\\/\\/youtu.be\\/lVDqFq63OpI?si=x&quot;}" data-widget_type="video.default"></div>`),
    );
    expect(extract(html, "")).toEqual([
      { t: "img", src: "/wp-content/uploads/2024/04/a-300x200.png", alt: "Esteira A", w: 300, h: 200 },
      { t: "link", text: "Entrar em contato", href: "/contato" },
      { t: "video", id: "lVDqFq63OpI" },
    ]);
  });

  test("formulário antigo vira link para o formulário do site novo", () => {
    const html = page(top(`<h2>Peça o seu</h2><div data-widget_type="html.default"><div id="rdstation-x"></div><script>new RDStationForms()</script></div>`));
    expect(extract(html, "")).toEqual([
      { t: "h2", text: "Peça o seu" },
      { t: "link", text: "Entrar em contato", href: "/contato" },
    ]);
  });

  test("contador mostra o número final, não o zero da animação", () => {
    const html = page(top(`<div data-widget_type="counter.default"><span data-to-value="500">0</span><div>Clientes</div></div>`));
    expect(extract(html, "")).toEqual([{ t: "p", text: "500 Clientes" }]);
  });

  test("galeria do tema antigo, sem Elementor, entrega só a foto, sem o logo do topo", () => {
    const html = `<html><body><header><img src="/wp-content/uploads/elementor/thumbs/Logo-Demakine-2-x.png"></header>
<div class="container"><img src="https://antigo.demakine.com.br/wp-content/uploads/2015/06/seara-600x330.png" width="600" height="330" alt=""></div></body></html>`;
    expect(extract(html, "Seara")).toEqual([{ t: "img", src: "/wp-content/uploads/2015/06/seara-600x330.png", alt: "Seara", w: 600, h: 330 }]);
  });

  test("tabela de modelo mantém linhas e colunas", () => {
    const html = page(top(`<div data-widget_type="text-editor.default"><table><thead><tr><th><b>MODELO</b></th><th>ETH5</th></tr></thead><tbody><tr><td>Altura mínima</td><td>700 mm</td></tr></tbody></table></div><p>depois</p>`));
    expect(extract(html, "")).toEqual([
      { t: "table", rows: [["MODELO", "ETH5"], ["Altura mínima", "700 mm"]] },
      { t: "p", text: "depois" },
    ]);
  });

  test("botão que descia até o formulário antigo leva para /contato", () => {
    const html = page(top(`<a class="elementor-button" href="#contato">Solicite seu orçamento</a>`));
    expect(extract(html, "")).toEqual([{ t: "link", text: "Solicite seu orçamento", href: "/contato" }]);
  });

  test("legenda da galeria do WordPress fica presa à foto", () => {
    const html = page(top(`<dl class="gallery-item"><dt><a><img src="/wp-content/uploads/a.png" width="300" height="300" alt=""></a></dt><dd class="wp-caption-text gallery-caption">Esteira inclinada</dd></dl>`));
    expect(extract(html, "")).toEqual([{ t: "img", src: "/wp-content/uploads/a.png", alt: "Esteira inclinada", w: 300, h: 300, cap: "Esteira inclinada" }]);
  });

  test("foto repetida (versão de celular e miniatura) entra uma vez; selo em SVG pode repetir", () => {
    const html = page(top(`<img src="/wp-content/uploads/a.png"><img src="/wp-content/uploads/a-100x100.png"><img src="/wp-content/uploads/s.svg"><img src="/wp-content/uploads/s.svg">`));
    expect(extract(html, "").map((b) => (b.t === "img" ? b.src : b.t))).toEqual(["/wp-content/uploads/a.png", "/wp-content/uploads/s.svg", "/wp-content/uploads/s.svg"]);
  });

  test("botão com o prefixo /produtos-e-servicos/ do antigo vai direto para a página", () => {
    const html = page(top(`<a class="elementor-button" href="https://antigo.demakine.com.br/produtos-e-servicos/linha-transporte/">Linha</a><a class="elementor-button" href="/produtos-e-servicos/beneficiamento-e-classificacao">Beneficiamento</a>`));
    expect(extract(html, "").map((b) => (b.t === "link" ? b.href : b.t))).toEqual(["/linha-transporte", "/projetos-especiais"]);
  });
});
