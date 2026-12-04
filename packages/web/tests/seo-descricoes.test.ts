import { describe, expect, test } from "bun:test";
import arquivo from "../src/web/data/arquivo.json";
import antigo from "../src/web/data/antigo/index.json";
import { ANTIGO_DUPLICADOS } from "../src/web/lib/antigo-types";

type Meta = { path: string; title: string; description: string };
const antigas: Meta[] = antigo.filter((p) => !(p.path in ANTIGO_DUPLICADOS));
const trintaETres: Meta[] = arquivo.pages.map((p) => {
  const pt = p.pt as { name: string; meta?: string; title?: string };
  return { path: `/${p.slug}`, title: pt.title ?? `${pt.name} - Demakine`, description: pt.meta ?? arquivo.common.pt.meta };
});
const todas = [...antigas, ...trintaETres];
const repetidos = (campo: "title" | "description") => {
  const vistos = new Map<string, string[]>();
  for (const p of todas) vistos.set(p[campo], [...(vistos.get(p[campo]) ?? []), p.path]);
  return [...vistos.values()].filter((v) => v.length > 1);
};

describe("descrição e título de cada página do site antigo (PT)", () => {
  test("nenhuma descrição repetida", () => expect(repetidos("description")).toEqual([]));
  test("nenhum título repetido", () => expect(repetidos("title")).toEqual([]));
  test("título até 60 caracteres", () => expect(todas.filter((p) => p.title.length > 60).map((p) => p.path)).toEqual([]));
  test("descrição entre 60 e 155 caracteres, sem travessão como pontuação", () => {
    expect(todas.filter((p) => p.description.length < 60 || p.description.length > 155).map((p) => `${p.path} ${p.description.length}`)).toEqual([]);
    expect(trintaETres.filter((p) => /[—–]/.test(p.description)).map((p) => p.path)).toEqual([]);
  });
});
