"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Aviso em pop-up (recesso de fim de ano). Aparece uma vez por sessao e
 * some sozinho depois da data final. Para trocar o aviso, mude os dados abaixo;
 * para desligar, deixe `until` no passado.
 */
const notice = {
  id: "recesso-2026",
  /** Ultimo dia em que o aviso aparece (horario de Brasilia). */
  until: "2027-01-23T23:59:59-03:00",
  image: "/img/recesso-2026.webp",
  imageMobile: "/img/recesso-2026-mobile.webp",
  width: 1774,
  height: 887,
  alt: "Marchi Gomes Advogados informa que estará em recesso de 23 de dezembro de 2026 a 23 de janeiro de 2027. Desejamos boas festas a você e à sua família.",
};

export function NoticePopup() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const key = `mg-aviso-${notice.id}`;

  useEffect(() => {
    if (Date.now() > new Date(notice.until).getTime()) return;
    try { if (sessionStorage.getItem(key)) return; } catch {}
    // Espera a abertura do site terminar antes de mostrar
    const t = setTimeout(() => setOpen(true), 2600);
    return () => clearTimeout(t);
  }, [key]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    setOpen(false);
    try { sessionStorage.setItem(key, "1"); } catch {}
  }

  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aviso de recesso"
      className="notice-in fixed inset-0 z-[96] flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm sm:p-8"
      onClick={close}
    >
      <div className="notice-card relative w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <picture>
          <source media="(max-width: 640px)" srcSet={notice.imageMobile} />
          <img
            src={notice.image}
            width={notice.width}
            height={notice.height}
            alt={notice.alt}
            className="block h-auto w-full rounded-[1.25rem] shadow-2xl shadow-black/60 ring-1 ring-copper/40"
          />
        </picture>
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          aria-label="Fechar aviso"
          className="absolute -right-2 -top-2 flex h-11 w-11 items-center justify-center rounded-full bg-copper-hi text-ink shadow-lg shadow-black/40 transition-transform hover:scale-110 sm:-right-4 sm:-top-4"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
    </div>
  );
}
