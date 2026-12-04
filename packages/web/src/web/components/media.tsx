import type { Block } from "@/lib/antigo-types";

export type Img = Extract<Block, { t: "img" }>;

export function Figure({ img }: { img: Img }) {
  return (
    <figure>
      <img src={img.src} alt={img.alt} width={img.w} height={img.h} loading="lazy" decoding="async" className="h-auto w-full rounded-xl" style={{ maxWidth: img.w }} />
      {img.cap && <figcaption className="mt-2 text-[13.5px] leading-snug text-dm-gray">{img.cap}</figcaption>}
    </figure>
  );
}

export function YouTube({ id }: { id: string }) {
  return (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${id}`}
      title="Vídeo da Demakine no YouTube"
      loading="lazy"
      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      className="mt-8 aspect-video w-full max-w-3xl rounded-xl border-0"
    />
  );
}
