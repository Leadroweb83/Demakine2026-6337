/**
 * Conteúdo próprio de equipamento sem motor e sem correia (hoje: Esteira de Roletes Livres).
 * A página de produto usa, por padrão, os textos de esteira motorizada; aqui eles são trocados.
 * Só entram dados da ficha técnica do produto e o que aparece nas fotos.
 */
import type { Hotspot } from "@/components/tools/hotspots";
import type { productExtras } from "./product-content";
import type { ProductMaintenance } from "./product-maintenance";

export type UnpoweredContent = {
  anatomyTitle: string[];
  /** posições em % da primeira foto do produto */
  hotspots: Hotspot[];
  extras: ReturnType<typeof productExtras>;
  maintenance: ProductMaintenance;
  specNote: string;
  quoteText: string;
};

const roletesLivres: UnpoweredContent = {
  anatomyTitle: ["Como essa esteira", "leva a carga", "sem motor"],
  hotspots: [
    { x: 33, y: 33, title: "Roletes em aço galvanizado", text: "Giram soltos sobre rolamentos. A caixa corre pela linha com um empurrão, sem consumir energia." },
    { x: 69, y: 30, title: "Estrutura em viga “U”", text: "Lateral reforçada que segura os roletes em toda a extensão. Aceita laterais de apoio em chapa, como opcional." },
    { x: 55, y: 37, title: "Montagem parafusada", text: "A estrutura é parafusada e se desmonta rápido, o que ajuda quando o layout muda." },
    { x: 54, y: 52, title: "Apoios reforçados", text: "Pés ligados por travessas e mãos-francesas sustentam a carga ao longo do trecho." },
    { x: 50, y: 75, title: "Regulagem de altura", text: "Os pés ajustam a altura de trabalho de 700 a 1.000 mm." },
    { x: 29, y: 79, title: "Sapatas de apoio", text: "Base plana para firmar no piso. Rodízios giratórios nos pés entram como opcional." },
  ],
  extras: {
    mistakes: [
      { title: "Largura menor que a maior caixa", text: "A linha sai com 50 ou 60 cm. Meça a maior caixa que vai passar e deixe folga dos dois lados." },
      { title: "Carga acima de 70 kg por metro", text: "Cada modelo suporta 70 kg por metro. Some o peso do que fica sobre o mesmo trecho no pico de volume, e não só o de uma caixa." },
      { title: "Fundo de caixa que não apoia bem", text: "Fundo mole, irregular ou caixa muito curta pode travar entre os roletes. Informe a menor embalagem antes do pedido." },
    ],
    install: [
      { title: "Espaço e comprimento", text: "Confira o comprimento total, de 5 a 12 m conforme o modelo, e o corredor para operar em volta." },
      { title: "Piso firme e plano", text: "Os pés precisam apoiar por igual. Piso irregular entorta a linha e a carga puxa para um lado." },
      { title: "Altura de trabalho", text: "Defina a altura entre 700 e 1.000 mm pela bancada ou pelo operador que vai receber a carga." },
      { title: "Trechos retos e curvos", text: "Desenhe o caminho da carga e marque onde precisa de curva antes de fechar o pedido." },
      { title: "Entrada e saída definidas", text: "Marque onde a caixa entra e onde sai: mesa, bancada ou outra esteira na mesma altura." },
    ],
    parts: [
      { title: "Roletes", text: "Reposição do rolete galvanizado na largura do seu modelo." },
      { title: "Rolamentos", text: "Rolete que trava ou faz ruído costuma pedir rolamento novo." },
      { title: "Parafusos e fixações", text: "Itens da montagem parafusada, para remontar a linha quando o layout muda." },
      { title: "Pés e sapatas", text: "Partes do apoio e da regulagem de altura." },
      { title: "Rodízios giratórios", text: "Para a versão que precisa mudar de lugar." },
      { title: "Laterais de apoio", text: "Chapa lateral que mantém a caixa dentro da linha." },
    ],
    faq: [
      { q: "Precisa de motor ou de energia elétrica?", a: "Não. Os roletes giram livres sobre rolamentos e a carga é empurrada pela linha." },
      { q: "Quais comprimentos e larguras existem?", a: "São 7 modelos ERL, de 5 a 12 m, com largura de 50 ou 60 cm." },
      { q: "Quanto peso a esteira de roletes aguenta?", a: "Cada modelo suporta 70 kg por metro." },
      { q: "Dá para fazer curva?", a: "Sim. Trechos retos e curvos podem ser combinados para montar linhas de picking e separação." },
      { q: "A linha pode mudar de lugar depois?", a: "A estrutura é parafusada e se desmonta rápido. Com os rodízios giratórios, que são opcionais, o deslocamento fica mais fácil." },
    ],
  },
  maintenance: {
    intro: "Equipamento simples de cuidar: o que importa é rolete girando solto, fixação firme e linha nivelada.",
    plan: [
      {
        period: "Todo dia, antes de usar",
        items: [
          "Passar uma caixa vazia pela linha e ver se algum rolete está travado",
          "Retirar sujeira, fitas e pedaços de embalagem presos entre os roletes",
          "Conferir se todos os pés estão apoiados no piso",
        ],
      },
      {
        period: "Toda semana",
        items: [
          "Girar rolete por rolete e anotar ruído, folga ou giro pesado",
          "Apertar os parafusos da estrutura e dos pés",
          "Conferir se a linha continua nivelada, principalmente nas emendas entre trechos",
        ],
      },
      {
        period: "Todo mês",
        items: [
          "Trocar rolete amassado ou com rolamento ruidoso",
          "Verificar a pintura e tratar pontos com ferrugem",
          "Testar rodízios e travas, quando houver",
        ],
      },
    ],
    always: [
      "Não subir nem sentar sobre a linha",
      "Respeitar o limite de 70 kg por metro",
      "Não usar os roletes como bancada para bater ou cortar",
      "Esvaziar o trecho antes de desmontar ou mudar o layout",
    ],
  },
  specNote: "Valores de referência de fábrica. Comprimento, largura e altura podem ser ajustados conforme o projeto.",
  quoteText: "Para acelerar, informe: o tamanho e o peso da menor e da maior caixa, o comprimento, a largura e a altura de trabalho. Se tiver fotos do local, melhor ainda: mande no WhatsApp.",
};

const bySlug: Record<string, UnpoweredContent> = { "esteira-de-roletes-livres": roletesLivres };

export function unpoweredContent(slug: string): UnpoweredContent | undefined {
  return bySlug[slug];
}
