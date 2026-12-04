import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const dist = join(import.meta.dir, "..", "dist");
const corpo = (path: string) => {
  const html = readFileSync(join(dist, `${path}.html`), "utf8");
  return html.slice(html.indexOf("<main"), html.indexOf("</main>"));
};

// precisa do build (dist/)
describe("botão para o catálogo atual nas páginas antigas de produtos", () => {
  test("as três levam a /produtos", () => {
    for (const p of ["/nossos-produtos", "/pagina-produtos", "/gallery/produtos"]) {
      expect(corpo(p)).toContain('href="/produtos"');
      expect(corpo(p)).toContain("Ver produtos");
    }
  });
  test("as outras páginas antigas não ganham o botão", () => {
    expect(corpo("/gallery/seara")).not.toContain("Ver produtos");
  });
});
