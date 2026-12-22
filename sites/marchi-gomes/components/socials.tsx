import { site } from "@/content/site";
import { whatsappHref } from "@/lib/site";
import { InstagramIcon, LinkedInIcon, WhatsAppIcon } from "./icons";

/** Icones das redes do escritorio. So aparece a rede que tem link em content/site.ts. */
export function Socials({ className = "", tabIndex }: { className?: string; tabIndex?: number }) {
  const items = [
    site.social.instagram && { label: "Instagram", href: site.social.instagram, Icon: InstagramIcon, event: "instagram" },
    site.social.linkedin && { label: "LinkedIn", href: site.social.linkedin, Icon: LinkedInIcon, event: "linkedin" },
    site.contact.whatsapp && { label: "WhatsApp", href: whatsappHref(), Icon: WhatsAppIcon, event: "whatsapp_redes" },
  ].filter(Boolean) as { label: string; href: string; Icon: typeof InstagramIcon; event: string }[];
  if (items.length === 0) return null;
  return (
    <ul className={`flex items-center gap-3 ${className}`}>
      {items.map(({ label, href, Icon, event }) => (
        <li key={label}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${label} da ${site.name}`}
            data-event={event}
            data-cursor-label={label}
            tabIndex={tabIndex}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-copper/40 text-copper transition-all duration-300 hover:-translate-y-0.5 hover:border-copper-hi hover:bg-copper-hi hover:text-ink"
          >
            <Icon className="h-5 w-5" />
          </a>
        </li>
      ))}
    </ul>
  );
}
