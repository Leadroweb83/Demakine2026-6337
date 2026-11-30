/** Campanha de Black Friday 2026: o banner da home usa estes dados e sai sozinho na data de `fim`. */
export const BLACK_FRIDAY = {
  href: "https://www.demakine.com.br/blackfriday",
  image: "/img/site/blackfriday-2026.webp",
  imageSmall: "/img/site/blackfriday-2026-960.webp",
  /** o texto está dentro da arte: a descrição precisa dizer o mesmo para quem não a enxerga */
  alt: "Black Friday Demakine: até 30 de novembro, condições especiais, parcelamento no cartão sem juros e equipamentos à pronta entrega. Fale com a nossa equipe (abre em nova janela)",
  /** primeiro instante sem o banner: meia-noite de Brasília depois de quarta-feira, 02/12 (a arte cita 30/11; o dono pediu para deixar até quarta) */
  fim: "2026-12-03T00:00:00-03:00",
};

export const campanhaAtiva = (agora: Date) => agora.getTime() < Date.parse(BLACK_FRIDAY.fim);
