/** Regras de nome e tipo da mídia do WordPress antigo no Supabase Storage. */
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** Tipos aceitos pelo bucket `legado`. Qualquer outra extensão interrompe o envio. */
export const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  pdf: "application/pdf",
  zip: "application/zip",
  mp4: "video/mp4",
  mov: "video/quicktime",
};

/** Caminho relativo a `wp-content/uploads/` vira chave aceita pelo Storage (que recusa acentos). */
export function toKey(relPath: string): string {
  return relPath
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^A-Za-z0-9_./-]/g, "-");
}

export function contentType(path: string): string {
  const type = TYPES[path.slice(path.lastIndexOf(".") + 1).toLowerCase()];
  if (!type) throw new Error(`extensão não permitida: ${path}`);
  return type;
}

/** Arquivos sob `root`, como caminhos relativos com `/`, sem ocultos. */
export function listFiles(root: string): string[] {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith("."))
    .map((e) => relative(root, join(e.parentPath, e.name)).split(sep).join("/"))
    .sort();
}

export type Upload = { file: string; key: string; type: string };

export function planUploads(files: string[]): Upload[] {
  const seen = new Map<string, string>();
  return files.map((file) => {
    const key = toKey(file);
    const other = seen.get(key);
    if (other !== undefined) throw new Error(`chave repetida ${key}: ${other} e ${file}`);
    seen.set(key, file);
    return { file, key, type: contentType(file) };
  });
}
