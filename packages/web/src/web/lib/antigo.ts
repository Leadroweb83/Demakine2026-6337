/**
 * Conteúdo das páginas do site antigo: um arquivo por página, baixado só por quem abre a página
 * (41 mil palavras não vão no pacote de todo visitante).
 */
import type { Block } from "./antigo-types";

const files = import.meta.glob<Block[]>("../data/antigo/*.json", { import: "default" });
const loaded = new Map<string, Block[]>();
const pending = new Map<string, Promise<Block[]>>();

/** Conteúdo já baixado (na hidratação, vem pronto por preloadRoute). */
export const cachedAntigo = (path: string) => loaded.get(path);

export function loadAntigo(path: string): Promise<Block[]> {
  let wait = pending.get(path);
  if (!wait) {
    const file = files[`../data/antigo/${path.slice(1).split("/").join("__")}.json`];
    wait = (file ? file() : Promise.resolve([])).then((blocks) => {
      loaded.set(path, blocks);
      return blocks;
    });
    // falhou o download: a próxima tentativa baixa de novo
    wait.catch(() => pending.delete(path));
    pending.set(path, wait);
  }
  return wait;
}
