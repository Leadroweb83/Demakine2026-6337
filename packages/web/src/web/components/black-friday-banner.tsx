import { useEffect, useState } from "react";
import { BLACK_FRIDAY, campanhaAtiva } from "@/lib/black-friday";
import { locale } from "@/lib/i18n";

/**
 * Faixa da Black Friday logo abaixo do topo da home. A arte aparece inteira (tem texto nas duas pontas, não pode cortar).
 * Sai da página no navegador quando o prazo acaba, sem precisar publicar o site de novo.
 */
export function BlackFridayBanner() {
  const [ativa, setAtiva] = useState(true);
  useEffect(() => setAtiva(campanhaAtiva(new Date())), []);
  // arte e campanha só em português
  if (locale() !== "pt" || !ativa) return null;

  return (
    <section aria-label="Black Friday Demakine" className="bg-[#00031a]">
      <a
        href={BLACK_FRIDAY.href}
        target="_blank"
        rel="noopener"
        className="mx-auto block max-w-[1920px] focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-white"
      >
        <img
          src={BLACK_FRIDAY.image}
          srcSet={`${BLACK_FRIDAY.imageSmall} 960w, ${BLACK_FRIDAY.image} 1920w`}
          sizes="(max-width: 1920px) 100vw, 1920px"
          width={1920}
          height={800}
          alt={BLACK_FRIDAY.alt}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full"
        />
      </a>
    </section>
  );
}
