import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = mkdtempSync(join(tmpdir(), "legado-check-"));
mkdirSync(join(root, "2019/04"), { recursive: true });
writeFileSync(join(root, "2019/04/CABEÇA.jpg"), "abc");
const servers: { stop(force?: boolean): void }[] = [];
afterAll(() => {
  for (const s of servers) s.stop(true);
  rmSync(root, { recursive: true, force: true });
});

async function run(handler: (path: string) => Response) {
  const server = Bun.serve({ port: 0, fetch: (req) => handler(decodeURIComponent(new URL(req.url).pathname)) });
  servers.push(server);
  const proc = Bun.spawn(["bun", "vite/legado/check.ts", `http://localhost:${server.port}`, root], { stdout: "pipe", stderr: "pipe" });
  return { code: await proc.exited, out: await new Response(proc.stdout).text() };
}
const ok = (path: string) =>
  path.normalize("NFC") === "/wp-content/uploads/2019/04/CABEÇA.jpg" ? new Response("abc") : new Response("no", { status: 404 });

test("passa quando todo arquivo abre e o inexistente dá 4xx", async () => {
  const r = await run(ok);
  expect(r.out).toContain("conferidos 1, falhas 0");
  expect(r.code).toBe(0);
});
test("falha quando o tamanho não bate", async () => {
  const r = await run((p) => (p.endsWith("nao-existe-xyz.jpg") ? new Response("", { status: 404 }) : new Response("abcd")));
  expect(r.code).toBe(1);
});
test("falha quando o inexistente responde 200", async () => {
  const r = await run(() => new Response("abc"));
  expect(r.code).toBe(1);
  expect(r.out).toContain("nao-existe-xyz.jpg");
});
test("falha quando o arquivo sai com x-robots-tag none", async () => {
  const r = await run((p) => (p.endsWith("nao-existe-xyz.jpg") ? new Response("", { status: 404 }) : new Response("abc", { headers: { "x-robots-tag": "none" } })));
  expect(r.code).toBe(1);
  expect(r.out).toContain("x-robots-tag");
});
