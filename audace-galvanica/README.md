# Audace Galvânica | Landing page

HTML5 + CSS3 + JavaScript puro, sem framework e sem build. Abra `index.html` no navegador.

## Estrutura

```
index.html      Estrutura semântica com todos os textos em HTML real
styles.css      Tokens da marca, layout e responsivo
script.js       Menu mobile e formulário (motions só na Fase 10)
fonts/          Libre Baskerville + Manrope auto-hospedadas (SIL OFL)
logo/           Logo oficial, versão negativa usada na página
images/         fotos/ (ensaio da marca), og/, overlays/
icons/svg/      Ícones SVG fornecidos
robots.txt      Rastreamento liberado (linha do sitemap entra com o domínio)
404.html        Página de erro com a marca (noindex)
vercel.json     Vercel: noindex só em *.vercel.app (link de teste) e cache longo para imagens/fontes
```

Fora da pasta publicada, em `../audace-galvanica-fonte/`: a arte aprovada (`reference/`), os arquivos
originais do pacote (`originais/`) e o logo oficial transparente (`logo/`). Nada disso vai para o ar.

## Status das fases

| Fase | Etapa | Status |
|---|---|---|
| 0 | Preparação | concluída |
| 1 | Identidade e estrutura | concluída (layout calibrado na arte aprovada) |
| 2 a 5 | Hero, consultoria, estratégia, benefícios | concluídas (fundos + ícones SVG) |
| 6 a 8 | Etapas, CTA, rodapé | concluídas (assets oficiais da Drive) |
| 9 | Validação estática | concluída: 390, 820, 1024, 1262, 1440 e 1920 px; Lighthouse 100/100/100/100 (desktop) e 99/100/100/100 (mobile) |
| 10 | Motion | concluída: Tier 1 + parte do Tier 2 (ver abaixo); Lighthouse mantido, CLS 0 |

## Dados do cliente (confirmados)

- Endereço: Av. Marechal Floriano Peixoto, 176 - Parque Hipolyto, Limeira - SP, 13486-554.
  Rodapé mostra "Limeira - SP" (como na arte) com link para o mapa; endereço completo no JSON-LD.
- WhatsApp: (19) 97179-3528. Instagram: https://www.instagram.com/audacegalvanica/
- Formulário: valida os 7 campos, envia um e-mail organizado (tabela, via FormSubmit) e abre o WhatsApp da Audace
  com os dados. O e-mail identifica a origem ("Landing page Audace Galvânica" + utm_*/gclid/fbclid) e traz data/hora
  e link para responder pelo WhatsApp; a mensagem do WhatsApp termina com "Enviado pela landing page".
  E-mail de destino (`data-email` no `<form>`): daniel@audacegalvanica.com.br. No primeiro envio o FormSubmit manda um
  e-mail de ativação para esse endereço (clicar em "Activate Form" uma única vez). Campo `_honey` barra robôs.
  CRM: com o endereço /exec do Apps Script em `data-crm` no `<form>`, cada envio também cria o lead no Audace CRM
  (veja `../audace-crm/README.md`). Com `data-crm=""` o envio ao CRM fica desligado.
- "Qual é a sua principal necessidade?" virou lista. As opções foram propostas pelo desenvolvimento
  e aprovadas pelo cliente.

## Paleta e fotos (atualização do cliente)

- Paleta aplicada em tudo o que não é texto: fundos #0A0A0A e grafite #1C1C1E, off-white #F7F6F1 nas
  seções claras, dourados #C3AA68 e #887040 em botões, linhas, bordas e ícones, vermelho #C01920 e azul
  #193D89 na barra de leitura e nos brilhos, cinza #4D4D4D nas bordas dos campos. **Textos, cores dos
  textos e fontes não mudaram** (inclusive o dourado #C9A35D das frases em destaque).
- Fotos do ensaio em `images/fotos/` (WebP 420w/700w/860w/1122w + JPG de fallback):
  hero `kit-prateado-pedra-agua`; consultoria `modelo-semijoias-prateadas-luz-azul`; estratégia
  `processo-banho-galvanico-correntes`; etapas `modelo-semijoias-prateadas-olhar`, `kit-semijoias-prateadas-zirconias`,
  `conjunto-semijoias-douradas-floral`; formulário `kit-semijoias-pedra-luz-azul`; fundo do Instagram
  `modelo-colar-corrente-prateado` com véu grafite #1C1C1E e azul #193D89; Onde estamos com as peças
  `kit-semijoias-prateadas-zirconias` ao lado do texto, fundo grafite com brilho azul e mapa colorido em faixa larga (a vitrine de fotos no Instagram foi retirada a pedido do cliente).
- As fotos ficam do lado oposto ao texto e se fundem ao preto por máscara, mantendo as posições dos textos da arte.
  No hero a foto fica entre o texto e as palavras laterais, para "Brilho / Qualidade..." não cobrir os brincos.
  No celular, a foto do hero ocupa o topo e o texto entra logo abaixo.
- Imagem de compartilhamento (OG) refeita com a foto nova do hero.
- Os fundos e recortes anteriores (arte aprovada) saíram do ar e estão em `../audace-galvanica-fonte/imagens-anteriores/`.
- Consultoria e Como funciona: fundo em degradê grafite #1C1C1E para azul #193D89.
- Feixes de luz (componente "Beams Background" pedido pelo cliente) nas seções azuis: Consultoria, Como funciona,
  Instagram e Onde estamos. O original é React + Tailwind + motion; o site é HTML/CSS/JS puro por regra do briefing,
  então foi reescrito em JS puro (canvas em 1/4 da resolução com desfoque em CSS, anima só com a seção na tela,
  pausa com a aba oculta e fica parado com movimento reduzido). Cores no azul da paleta, com alguns feixes dourados.
- Mapa: pin com o símbolo da logo (recortado do arquivo oficial, sem redesenho) sobre o centro do mapa, cobrindo o
  marcador padrão. O mapa não arrasta; o clique abre o perfil no Google Maps.
- Antes e depois (entre Como funciona e Instagram): slider de comparação (componente "Image Comparison Slider"
  reescrito em JS puro: arrastar com mouse/toque, setas do teclado num campo de faixa acessível, varredura curta
  na primeira exibição). As duas imagens do anel foram **geradas com IA no Canva a pedido do cliente** (a bruta é
  uma edição da dourada, mesmo enquadramento) e a seção diz "Imagem ilustrativa do processo". O cliente optou por manter as imagens de IA. Se um dia houver fotos reais do mesmo anel, substituir: `images/anel/anel-bruto*` e `images/anel/anel-banhado-ouro*` (1680×944).
- Rodapé: faixa com "© ano Audace Galvânica. Todos os direitos reservados." (ano atualizado por JS) e "Produzido por"
  com a logo da Leal MKT (link para https://lealmkt.com em nova aba).
- Animações presas à rolagem com GSAP 3.15 + ScrollTrigger (licença padrão gratuita, hospedados em `vendor/`,
  baixados só depois da página abrir para não competir com a foto do hero). Em `scroll.js`:
  2 hero em camadas; 3 Como funciona fixa no desktop com as etapas acendendo uma a uma; 7 frase da consultoria
  palavra por palavra; 8 formulário que cresce, fundo que escurece e botão que brilha no centro; 9 menu que marca a
  seção na tela; 10 mapa com zoom e pin que cai. Sem GSAP (ou com movimento reduzido), valem as animações de script.js.
- Anel e brinco 3D (three.js, feitos em código): anel de dois fios torcidos com bordas de milgrain; brinco com
  tarraxa em cúpula, coroa de bolinhas, argola e pingente em gota com moldura dupla, contorno de bolinhas e filigrana.
  Movimento lento. Retiradas do hero a pedido do cliente; aparecem só no Antes e depois, nas laterais da imagem principal (no celular, abaixo dela) com 15% atrás da imagem, indo
  do bruto ao ouro conforme a seção entra. Fonte: `../audace-galvanica-fonte/src/joias3d.js`
  (`npm install && npm run build:3d` gera `vendor/joias3d.min.js`). Só baixa com GPU real, depois da página abrir;
  vigia de quadros e movimento reduzido desligam. Teste sem GPU: `?3d=force`.
- WhatsApp flutuante: "Estamos online" com ponto verde pulsando das 7h às 18h (horário de Brasília), "Fale conosco"
  fora do horário; perto do rodapé vira só o ícone; no celular aparece depois do hero.
- Parallax do hero: opção 3 escolhida pelo cliente (`data-parallax="3"`): hero fixo por 85% da tela, a janela da foto
  se abre até a largura toda e o texto sai. O espaço do pin é reservado no CSS desde o início (sem CLS). No celular
  usa a opção 1 (camadas). As outras seguem testáveis por `?parallax=1|2`.
- Curvas (easings.net): padrão CSS `cubic-bezier(.22, 1, .36, 1)` (easeOutQuint) e GSAP `expo.out`.
- Lenis 1.3 (MIT, `vendor/lenis.min.js`, ~5 KB): rolagem suave sincronizada com o ScrollTrigger, só no desktop com
  mouse e sem movimento reduzido; links do menu rolam suavemente respeitando o cabeçalho.
- Ondas no estilo Haikei (`images/overlays/ondas-claras.svg`, 1,4 KB): fundo das seções claras (Diferenciais e
  Perguntas frequentes), em tons de off-white com fio dourado da paleta.
- Lighthouse após a troca: mobile 98/100/100/100, desktop 100/100/100/100, CLS 0.

## Decisões sobre os assets (versão anterior, histórico)

- Os fundos `section_01` a `section_03` já trazem a fotografia e as formas geométricas embutidas.
  Por isso a página não sobrepõe `hero_galvanic_chain`, `consult_model`, `inspection_ring_tweezers`
  nem os overlays SVG: eles duplicariam a imagem. No mobile, o próprio fundo é recortado.
- Todos os assets vêm do pacote oficial na Drive (fundos em 3156 px). A página serve WebP em 1600w/3156w
  (≈640 KB no total) com o PNG de nome oficial como fallback.
- Nitidez (aprovado pelo cliente): os arquivos "4x" do pacote eram só a arte de 789 px ampliada (medido:
  0,08/255 de detalhe a mais). Hero, consultoria, estratégia, CTA, anéis e etapas foram reconstruídos com
  super-resolução Real-ESRGAN x4plus (ONNX, CPU), a partir do tamanho real de cada imagem. A IA recria
  texturas finas; feições e composição não mudam. Os arquivos originais do pacote ficam em `../audace-galvanica-fonte/originais/`.
  Fundos servidos em WebP 900w/1600w/3156w.
- CTA: o fundo `section_06` traz os anéis muito ampliados, com um corte vertical, atrás da frase. Um véu
  escuro em CSS garante a leitura e `cta_rings_4x` (recorte exato da arte, 390×164u) ocupa o canto inferior.
- Logo, versão negativa: além da cor dos textos (opção B), a borda do símbolo teve a sobra do fundo branco
  removida (cor pura + transparência) e 45 manchas de ruído < 170 px foram apagadas; glifos e estrelas intactos.
- Estratégia: palavras laterais descem para a faixa mais escura do fundo, abaixo do anel (aprovado).
- Logo (opção B aprovada pelo cliente): `audace_logo_negative_*` é o arquivo oficial com apenas a cor
  dos textos alterada ("Audace" #F8F6F2, "Galvânica" #BFC1C1). Símbolo, formas, proporções e
  transparência idênticos ao original. O arquivo oficial `audace_logo_transparent_4x.png` fica intacto.
- Textos seguem `copy/copy.json` do pacote na Drive (descrições dos benefícios em minúscula; todos os
  campos do formulário obrigatórios). "Qual é a sua principal necessidade?" segue como texto livre
  porque o copy.json pede um select mas não traz as opções.
- Hero e consultoria reconstruídos a partir da própria arte aprovada: o fundo `section_01` do pacote trazia
  a corrente ampliada fora do enquadramento aprovado e o `section_02` uma forma geométrica serrilhada que
  não existe na arte. As áreas de texto da arte foram removidas por preenchimento (OpenCV Telea) sobre
  fundo desfocado; hero usa o painel escuro do pacote à esquerda. Depois, Real-ESRGAN x4.

## Motion (Fase 10)

Implementados (números do briefing): 1 parallax do hero, 2 zoom lento, 3 título por máscara, 5 brilho no CTA,
6 micro-lift, 9 parallax da modelo, 11/24 dourado progressivo, 13 palavras laterais em sequência, 14 ícones
desenhados, 15 benefícios em sequência, 16 hover dos benefícios, 17 números por máscara, 18 linha de progresso
das etapas, 19 cortina nas fotos, 20 etapa ativa, 21 luz do cursor nas joias, 25 entrada do formulário,
26 foco dourado nos campos, 28 estado do envio, 29 barra de leitura, 30 entrada do logo, 31/32 cabeçalho
de vidro compacto, 33 sublinhado do menu, 35 grão, 36 brilho atmosférico, 38 fade das imagens, 39 âncoras
suaves com compensação, 40 WhatsApp flutuante, 41 pulso único do CTA, 43 rodapé em sequência, 44 hover social,
45 movimento reduzido.

Fora de propósito: 4 e 42 (reflexo/varredura extra competiria com o brilho do CTA), 8 (as formas já estão
no fundo), 10/37 (as seções já fazem a transição de tom), 12 (a estratégia já tem a entrada do texto),
23 (a seção do CTA é curta demais para texto fixo na rolagem), 34 (cursor customizado atrapalha o uso).

Regras: estados iniciais só sob `.js-motion`, definida no `<head>` quando há JS, IntersectionObserver e
o usuário não pediu movimento reduzido; se `script.js` não carregar em 4 s, tudo aparece. Só transform e
opacity animam; parallax e luz do cursor apenas em desktop com mouse.

## Seções adicionadas após a aprovação

Ordem final: hero, consultoria, estratégia, diferenciais, como funciona, **Instagram**, formulário,
**perguntas frequentes**, **onde estamos (mapa)**, rodapé. As três novas não existem na arte e seguem
o mesmo sistema visual.

- Instagram (feed automático via Behold): crie o feed em https://behold.so conectando @audacegalvanica,
  copie o Feed ID e cole em `data-behold-feed-id` no `index.html`. Sem ID, a seção mostra um cartão com
  link para o perfil (nenhuma imagem inventada). O widget só carrega quando a seção se aproxima da tela.
- Perguntas frequentes: 6 perguntas com dados estruturados FAQPage. As respostas 4 (ouro, prata e ródio)
  e 5 (durabilidade) foram validadas pelo cliente.
- Onde estamos: mapa do Google colorido apontando para o perfil "AUDACE GALVÂNICA - Banho de Semijoias"
  (Google Meu Negócio /g/11x8qrw4_f, também no sameAs do JSON-LD), endereço completo,
  WhatsApp e botão "Como chegar".

## Publicação (teste)

Vercel, projeto `audace-galvanica` (conta Leandrweb83), raiz `audace-galvanica/`, saída `.`, sem build.
Link público de teste: https://audacegalvanica.vercel.app (também https://audace-galvanica.vercel.app) (noindex via `vercel.json`).
O projeto não está ligado ao Git para deploy automático: cada atualização é publicada sob demanda.
Proteção de acesso da Vercel desligada a pedido do cliente (link público).

## SEO (auditoria pré-lançamento)

Feito: title com Limeira-SP (54) e description (155) no tamanho; um H1 e hierarquia H2/H3 correta; 100% das imagens com
alt ou alt vazio decorativo e dimensões; JSON-LD ProfessionalService com endereço, telefone, contato,
serviço e Instagram; meta robots com prévia grande de imagem; Open Graph e Twitter Card com imagem
1200×630; robots.txt; 404 com a marca; arte e arquivos-fonte fora da pasta publicada.
Lighthouse SEO 100.

Domínio definitivo: https://audacegalvanica.com.br (www redireciona com 308). Feito: `<link rel="canonical">`,
`og:url`, `og:image`/`twitter:image` com URL absoluta, `url`/`@id`/`logo`/`image` no JSON-LD, `sitemap.xml` e linha
`Sitemap:` no robots.txt. DNS no Registro.br (e-mail do cliente fica na Hostinger, MX/TXT intocados):
`A @ 216.150.1.1` e `A @ 216.150.16.1` (IPs recomendados pela Vercel em nov/2026); `CNAME www 595eaf93b51ccd15.vercel-dns-017.com.`.
Os endereços *.vercel.app continuam com noindex (vercel.json); o domínio oficial é indexável.

## Sistema de medidas

No desktop (>= 1024px) todas as medidas usam `--u`: 1u = 1px da arte aprovada
(canvas de 789px). A escala acompanha a largura da tela e trava em 1.6.
Quebras de linha da arte usam `<br class="br-d">`, que somem abaixo de 1024px.

## Rastreamento (Google Ads e GA4)

- **Tag do Google:** container `GTM-K4X47S3G`, no topo do `<head>` de `index.html` e `404.html`, seguida de `tracking.js` (assíncrono).
- **Conversões do Google Ads (conta AW-18613933293):**
  - `wzyQCKrbsMUdEO2p6KtF`: formulário de consultoria. Dispara uma vez por envio, só depois que o FormSubmit confirma o e-mail (`script.js`), junto com o evento `generate_lead` (perfil, volume, necessidade e UF).
  - `cErWCK3bsMUdEO2p6KtF`: clique em qualquer link de wa.me, api.whatsapp.com ou whatsapp://, inclusive links criados no futuro. Vem junto com o evento `contact` (method `whatsapp` e `link_location` = seção do clique).
- **Eventos do GA4 (não são conversões):** `select_content` (CTAs de consultoria), `click_maps`, `click_instagram`, `view_form` (formulário 50% visível, uma vez), `faq_open` (texto da pergunta), `scroll_75` (uma vez por sessão).
- **Origem do lead:** gclid, gbraid, wbraid, utm_* e fbclid ficam guardados no `sessionStorage` (`audace_origem`). Vão para o e-mail (campos "Origem" e "Campanha"), para o CRM e para o fim da mensagem de WhatsApp ("Origem: Google Ads / campanha").
- **LGPD:** nome, WhatsApp e e-mail nunca entram nos eventos.
