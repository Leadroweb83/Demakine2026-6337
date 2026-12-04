/**
 * Confere se a mídia antiga abre pelo domínio do site, com o mesmo tamanho.
 * Uso: bun vite/legado/check.ts <baseUrl> <pasta wp-content/uploads>
 */
import { statSync } from "node:fs";
import { join } from "node:path";
import { listFiles } from "./keys";

/** Recusado pelo limite do Storage em 04/12/2026; nenhuma página o cita. */
const NOT_UPLOADED = new Set(["2025/05/IMG_5943.mov"]);
const PREFIX = "/wp-content/uploads/";

const [base, root] = process.argv.slice(2);
if (!base || !root) {
  console.error("Uso: bun vite/legado/check.ts <baseUrl> <pasta wp-content/uploads>");
  process.exit(2);
}

const url = (path: string) => base.replace(/\/$/, "") + PREFIX + path.split("/").map(encodeURIComponent).join("/");
const head = (path: string) =>
  fetch(url(path), { method: "HEAD", headers: { "accept-encoding": "identity" }, redirect: "manual" });

const files = listFiles(root).filter((f) => !NOT_UPLOADED.has(f));
const failures: string[] = [];
let next = 0;

await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (next < files.length) {
      const file = files[next++]!;
      try {
        const res = await head(file.normalize("NFC"));
        const size = statSync(join(root, file)).size;
        const got = Number(res.headers.get("content-length"));
        if (res.status !== 200 || got !== size) failures.push(`${file}: ${res.status}, ${got} de ${size} bytes`);
        // o Storage manda "none", que tira o arquivo do Google; o vercel.json tem que trocar
        const robots = res.headers.get("x-robots-tag");
        if (robots?.includes("none")) failures.push(`${file}: x-robots-tag ${robots}`);
      } catch (error) {
        failures.push(`${file}: ${(error as Error).message}`);
      }
    }
  }),
);

const missing = await head("nao-existe-xyz.jpg");
if (missing.status < 400 || missing.status > 499) failures.push(`nao-existe-xyz.jpg: ${missing.status}, esperado 4xx`);

for (const line of failures.slice(0, 20)) console.log(line);
console.log(`conferidos ${files.length}, falhas ${failures.length}`);
process.exit(failures.length ? 1 : 0);
