/**
 * Links das páginas de produto e dos guias do blog para as páginas do site antigo com mais cliques na busca.
 * Só em português: essas páginas não têm versão em outro idioma.
 */
export type AntigoLink = { href: string; label: string };

const L = {
  rosca: { href: "/rosca-transportadora", label: "Rosca transportadora: modelos e ficha técnica" },
  chupim: { href: "/rosca-chupim", label: "Rosca chupim: benefícios e aplicações" },
  canecas: { href: "/elevador-de-canecas", label: "Elevador de canecas: descrição e ficha técnica" },
  granel: { href: "/esteira-transportadora-para-granel", label: "Esteira transportadora para granel" },
  sacaria: { href: "/esteira-transportadora-para-sacaria", label: "Esteira transportadora para sacaria" },
  caminhao: { href: "/esteira-para-carregar-caminhao", label: "Esteira para carregar caminhão" },
  elevadorSacaria: { href: "/elevador-de-sacaria", label: "Elevador de sacaria: descrição e ficha técnica" },
  reciclagem: { href: "/esteira-de-reciclagem", label: "Esteira de reciclagem: como funciona" },
  fabricante: { href: "/fabricante-de-esteiras-transportadoras", label: "Fabricante de esteiras transportadoras" },
  peneira: { href: "/peneira-para-carvao", label: "Peneira para carvão: modelos" },
  dalla: { href: "/esteira-transportadora-dalla", label: "Esteira transportadora Dalla" },
  caixas: { href: "/esteira-transportadora-de-caixas-e-pacotes", label: "Esteira transportadora de caixas e pacotes" },
} satisfies Record<string, AntigoLink>;

export const ANTIGO_LINKS: Record<string, AntigoLink[]> = {
  "/produtos/rosca-transportadora": [L.rosca],
  "/produtos/rosca-transportadora-chupim": [L.chupim],
  "/produtos/elevador-de-canecas": [L.canecas],
  "/produtos/esteira-transportadora-para-granel": [L.granel],
  "/produtos/esteira-transportadora-para-sacaria": [L.sacaria, L.caminhao],
  "/produtos/elevador-de-sacaria": [L.elevadorSacaria],
  "/produtos/esteira-transportadora-para-reciclagem-triagem": [L.reciclagem],
  "/produtos/peneira-para-carvao": [L.peneira],
  "/produtos/esteira-transportadora-dalla": [L.dalla],
  "/produtos/esteira-transportadora-de-caixas": [L.caixas],
  "/blog/guia-completo-sobre-esteiras-transportadoras": [L.granel, L.sacaria, L.caminhao, L.caixas, L.reciclagem, L.dalla, L.fabricante],
  "/blog/guia-completo-sobre-roscas-transportadoras": [L.rosca, L.chupim, L.canecas],
};
