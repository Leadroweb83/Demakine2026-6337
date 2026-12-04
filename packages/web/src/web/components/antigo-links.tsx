import { Link } from "wouter";
import { ANTIGO_LINKS } from "@/lib/antigo-links";
import { locale } from "@/lib/i18n";

/** Lista de links no fim de produtos e guias do blog. Não aparece onde não há link ou fora do português. */
export function AntigoLinks({ path }: { path: string }) {
  const links = locale() === "pt" ? ANTIGO_LINKS[path] : undefined;
  if (!links) return null;
  return (
    <nav aria-label="Mais sobre este assunto" className="mt-10">
      <h3 className="text-[16.5px] font-bold text-dm-ink">Mais sobre este assunto</h3>
      <ul className="mt-3 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l) => (
          <li key={l.href} className="border-t border-dm-line">
            <Link href={l.href} className="block py-3.5 text-[15.5px] text-dm-gray hover:text-dm-blue">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
