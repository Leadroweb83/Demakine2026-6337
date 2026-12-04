/**
 * Envia a mídia do WordPress antigo para o bucket `legado`.
 * Uso: bun vite/legado/upload.ts <pasta wp-content/uploads> [--dry-run]
 * Pode rodar de novo: o que já está no bucket com o mesmo tamanho é pulado.
 */
import { statSync } from "node:fs";
import { join } from "node:path";
import { HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { LEGACY_BUCKET, s3 } from "../../src/api/lib/s3";
import { listFiles, planUploads, type Upload } from "./keys";

const root = process.argv[2];
const dryRun = process.argv.includes("--dry-run");
if (!root || root.startsWith("--")) {
  console.error("Uso: bun vite/legado/upload.ts <pasta wp-content/uploads> [--dry-run]");
  process.exit(2);
}

const uploads = planUploads(listFiles(root));
const bytes = uploads.reduce((sum, u) => sum + statSync(join(root, u.file)).size, 0);
console.log(`${uploads.length} arquivos, ${(bytes / 1024 ** 3).toFixed(2)} GiB, 0 chaves repetidas`);
if (dryRun) {
  console.log("dry-run: nada enviado");
  process.exit(0);
}
if (!process.env.S3_ENDPOINT || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
  console.error("Faltam as variáveis S3_* (use bun --env-file=...)");
  process.exit(2);
}

const total = { sent: 0, skipped: 0, failed: 0 };

async function exists(key: string, size: number) {
  try {
    const head = await s3.send(new HeadObjectCommand({ Bucket: LEGACY_BUCKET, Key: key }));
    return head.ContentLength === size;
  } catch (error) {
    if ((error as { name?: string }).name === "NotFound") return false;
    throw error;
  }
}

async function send({ file, key, type }: Upload) {
  const path = join(root!, file);
  const size = statSync(path).size;
  if (await exists(key, size)) {
    total.skipped++;
    return;
  }
  await s3.send(
    new PutObjectCommand({
      Bucket: LEGACY_BUCKET,
      Key: key,
      Body: new Uint8Array(await Bun.file(path).arrayBuffer()),
      ContentType: type,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  total.sent++;
}

let next = 0;
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (next < uploads.length) {
      const upload = uploads[next++]!;
      try {
        await send(upload);
      } catch (error) {
        total.failed++;
        console.error(`falhou ${upload.file}: ${(error as Error).name}`);
      }
      const done = total.sent + total.skipped + total.failed;
      if (done % 500 === 0) console.log(`${done}/${uploads.length}`);
    }
  }),
);

console.log(`enviados ${total.sent}, pulados ${total.skipped}, erros ${total.failed}`);
process.exit(total.failed ? 1 : 0);
