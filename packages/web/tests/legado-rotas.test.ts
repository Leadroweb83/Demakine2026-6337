import { expect, test } from "bun:test";
import vercel from "../vercel.json";

const BUCKET = "https://jxgzlkekxgtnkusefzlh.supabase.co/storage/v1/object/public/legado";
const all = vercel.rewrites as { source: string; destination: string }[];
const legado = all.filter((r) => r.destination.startsWith(BUCKET));

test("regra geral aponta para o bucket e vem depois das exceções", () => {
  expect(legado.at(-1)).toEqual({ source: "/wp-content/uploads/:path*", destination: `${BUCKET}/:path*` });
});
test("16 nomes acentuados têm regra própria, sem acento no destino", () => {
  const especiais = legado.slice(0, -1);
  expect(especiais.length).toBe(16);
  for (const r of especiais) {
    expect(r.source).toMatch(/^\/wp-content\/uploads\/[\x21-\x7e]+%C3%8[37][\x21-\x7e]*$/);
    expect(r.destination).toMatch(/^[\x21-\x7e]+$/);
  }
});
test("SVG antigo vai com sandbox, depois da regra geral de cabeçalhos", () => {
  const headers = vercel.headers as { source: string; headers: { key: string; value: string }[] }[];
  const i = headers.findIndex((h) => h.source === "/wp-content/uploads/(.*).svg");
  expect(i).toBeGreaterThan(headers.findIndex((h) => h.source === "/(.*)"));
  expect(headers[i]!.headers).toContainEqual({ key: "Content-Security-Policy", value: "default-src 'none'; style-src 'unsafe-inline'; sandbox" });
});
test("mídia antiga pode ser indexada: troca o x-robots-tag none que vem do Storage", () => {
  const headers = vercel.headers as { source: string; headers: { key: string; value: string }[] }[];
  const rule = headers.find((h) => h.source === "/wp-content/uploads/(.*)");
  expect(rule?.headers).toContainEqual({ key: "X-Robots-Tag", value: "all" });
});
