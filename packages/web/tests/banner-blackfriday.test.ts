/**
 * Banner da Black Friday logo abaixo do topo da home (só em português). Lê o HTML pré-renderizado (dist/):
 * rode o build de 3 passos antes. O banner sai sozinho no navegador quando a campanha acaba.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { BLACK_FRIDAY, campanhaAtiva } from "../src/web/lib/black-friday";

const html = (f: string) => readFileSync(`dist/${f}.html`, "utf8");
const home = () => html("index");
const link = () => home().match(/<a [^>]*href="https:\/\/www\.demakine\.com\.br\/blackfriday"[^>]*>[\s\S]*?<\/a>/)?.[0] ?? "";

describe("prazo da campanha", () => {
  test("o banner fica até o fim de quarta-feira, 02/12/2026, no horário de Brasília (pedido do dono)", () => {
    expect(campanhaAtiva(new Date("2026-11-30T23:59:59-03:00"))).toBe(true);
    expect(campanhaAtiva(new Date("2026-12-02T23:59:59-03:00"))).toBe(true);
    expect(campanhaAtiva(new Date("2026-12-03T00:00:00-03:00"))).toBe(false);
  });
});

describe("banner na home", () => {
  test("leva para /blackfriday em uma nova janela, com segurança", () => {
    expect(link()).not.toBe("");
    expect(link()).toMatch(/target="_blank"/);
    expect(link()).toMatch(/rel="[^"]*noopener[^"]*"/);
  });
  test("usa a arte inteira em alta qualidade, com tamanho declarado e descrição", () => {
    const img = link().match(/<img [^>]*>/)?.[0] ?? "";
    expect(img).toContain(`src="${BLACK_FRIDAY.image}"`);
    expect(img).toContain('width="1920"');
    expect(img).toContain('height="800"');
    expect(img).toMatch(/srcset="[^"]*960w[^"]*1920w"/i);
    expect(img).toMatch(/alt="Black Friday Demakine[^"]*30 de novembro[^"]*nova janela[^"]*"/);
    for (const src of [BLACK_FRIDAY.image, BLACK_FRIDAY.imageSmall]) expect(existsSync(`public${src}`), src).toBe(true);
  });
  test("fica logo abaixo do topo: depois do H1 e antes da primeira seção", () => {
    const t = home();
    const banner = t.indexOf('href="https://www.demakine.com.br/blackfriday"');
    expect(banner).toBeGreaterThan(t.indexOf("</h1>"));
    expect(banner).toBeLessThan(t.indexOf("<h2", t.indexOf("</h1>")));
  });
  test("não aparece nas versões em inglês e espanhol: a arte e a campanha são em português", () => {
    for (const f of ["en", "es"]) expect(html(f), f).not.toContain("demakine.com.br/blackfriday");
  });
});
