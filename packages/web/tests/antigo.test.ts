import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import index from "../src/web/data/antigo/index.json";

const dir = join(import.meta.dir, "..", "src", "web", "data", "antigo");
const file = (path: string) => join(dir, `${path.slice(1).replaceAll("/", "__")}.json`);
const blocks = (path: string) => JSON.parse(readFileSync(file(path), "utf8")) as { t: string; src?: string; w?: number; h?: number; href?: string }[];

describe("100 páginas do site antigo: dados", () => {
  test("100 caminhos únicos, cada um com arquivo, título e H1", () => {
    expect(index).toHaveLength(100);
    expect(new Set(index.map((p) => p.path)).size).toBe(100);
    for (const p of index) {
      expect(p.path).toMatch(/^\/[a-z0-9/-]+$/);
      expect(existsSync(file(p.path))).toBe(true);
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.h1.length).toBeGreaterThan(0);
    }
  });
  test("imagens têm endereço do site antigo e medidas; links nunca apontam para antigo.demakine", () => {
    for (const p of index)
      for (const b of blocks(p.path)) {
        if (b.t === "img") {
          expect(b.src).toStartWith("/wp-content/uploads/");
          expect(b.w! * b.h!).toBeGreaterThan(0);
        }
        if (b.t === "link") expect(b.href).not.toContain("antigo.demakine");
      }
  });
});
