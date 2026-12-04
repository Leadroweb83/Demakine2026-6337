import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { contentType, listFiles, planUploads, toKey } from "../vite/legado/keys";

const root = mkdtempSync(join(tmpdir(), "legado-"));
mkdirSync(join(root, "2019/04"), { recursive: true });
writeFileSync(join(root, "2019/04/CABEÇA.jpg"), "abc");
writeFileSync(join(root, "2019/04/.DS_Store"), "x");
afterAll(() => rmSync(root, { recursive: true, force: true }));

test("mantém caminho simples", () => {
  expect(toKey("2015/04/pimentao-07-600x400.jpg")).toBe("2015/04/pimentao-07-600x400.jpg");
});
test("tira acento sem mudar o resto", () => {
  expect(toKey("2019/04/CABEÇA-ELEVADOR-8POL.jpg")).toBe("2019/04/CABECA-ELEVADOR-8POL.jpg");
});
test("NFC e NFD dão a mesma chave", () => {
  const a = "2019/04/ELEVADOR-APRESENTAÇÃO.jpg";
  expect(toKey(a.normalize("NFD"))).toBe(toKey(a.normalize("NFC")));
});
test("troca caractere recusado pelo Storage por hífen", () => {
  expect(toKey("2020/01/foto nova (1)%.jpg")).toBe("2020/01/foto-nova--1--.jpg");
});
test("tipo vem da extensão, sem diferenciar maiúscula", () => {
  expect(contentType("a/b.JPG")).toBe("image/jpeg");
  expect(contentType("a/b.mov")).toBe("video/quicktime");
  expect(contentType("a/b.svg")).toBe("image/svg+xml");
});
test("extensão fora da lista é recusada", () => {
  expect(() => contentType("a/shell.php")).toThrow("shell.php");
});
test("listFiles devolve caminhos relativos e ignora arquivo oculto", () => {
  expect(listFiles(root).map((f) => f.normalize("NFC"))).toEqual(["2019/04/CABEÇA.jpg"]);
});
test("duas entradas com a mesma chave interrompem o envio", () => {
  expect(() => planUploads(["2019/CAÇA.jpg", "2019/CACA.jpg"])).toThrow("2019/CACA.jpg");
});
