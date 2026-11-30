import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import content from "../src/web/data/content.json";
import { unpoweredContent } from "../src/web/lib/product-unpowered";
import { videosFor, videoThumb } from "../src/web/lib/product-videos";

type Product = {
  slug: string; name: string; category: string; summary: string; description: string;
  features: string[]; applications: string[]; models: { model: string; specs: Record<string, string> }[];
  specKeys: string[]; images: string[]; seoTitle?: string; seoDesc?: string;
};
const products = (content as { products: Product[] }).products;
const roletes = products.find((p) => p.slug === "esteira-de-roletes-livres");
const noDash = (s: string) => !s.includes("—") && !s.includes("–");

describe("produto Esteira de Roletes Livres", () => {
  test("existe no catálogo, na categoria esteiras-transportadoras", () => {
    expect(roletes).toBeDefined();
    expect(roletes!.category).toBe("esteiras-transportadoras");
    expect(roletes!.name).toBe("Esteira de Roletes Livres");
  });
  test("tem os 7 modelos ERL com as medidas da página antiga", () => {
    const m = roletes!.models;
    expect(m.map((x) => x.model)).toEqual(["ERL5", "ERL6", "ERL7", "ERL8", "ERL9", "ERL10", "ERL12"]);
    expect(m[0]!.specs).toEqual({ Comprimento: "5 m", Largura: "50 ou 60 cm", "Altura mínima": "700 mm", "Altura máxima": "1.000 mm", Capacidade: "70 kg/m" });
    expect(m[6]!.specs["Comprimento"]).toBe("12 m");
  });
  test("não tem coluna Velocidade nem Motor (equipamento sem motor)", () => {
    expect(roletes!.specKeys).toEqual(["Comprimento", "Largura", "Altura mínima", "Altura máxima", "Capacidade"]);
    for (const m of roletes!.models) expect(Object.keys(m.specs)).not.toContain("Velocidade");
  });
  test("traz a ficha técnica da página antiga", () => {
    const f = roletes!.features.join(" | ").toLowerCase();
    for (const t of ["viga", "galvanizado", "rolamentos", "desmontagem rápida", "rodízios", "azul"]) expect(f).toContain(t);
  });
  test("título até 60 e descrição até 155 caracteres, com o termo", () => {
    expect(roletes!.seoTitle!.length).toBeLessThanOrEqual(60);
    expect(roletes!.seoDesc!.length).toBeLessThanOrEqual(155);
    expect(roletes!.seoTitle!.toLowerCase()).toContain("esteira de roletes livres");
  });
  test("texto sem travessão", () => {
    const all = [roletes!.summary, roletes!.description, ...roletes!.features, ...roletes!.applications, roletes!.seoTitle!, roletes!.seoDesc!];
    for (const s of all) expect(noDash(s)).toBe(true);
  });
});

const SLUG = "esteira-de-roletes-livres";
/** o que não existe numa esteira de roletes sem motor */
const DE_ESTEIRA_COM_MOTOR = /motor weg|motoriza|redutor|correia|talisca|el[ée]tric|disjuntor|trif[áa]sic|botoeira/i;

describe("fotos e vídeo da esteira de roletes", () => {
  test("tem as 10 fotos, em JPG e WebP, no disco", () => {
    expect(roletes!.images).toEqual(Array.from({ length: 10 }, (_, i) => `/img/produtos/${SLUG}/${i + 1}.webp`));
    for (const src of roletes!.images) {
      expect(existsSync(`public${src}`), src).toBe(true);
      expect(existsSync(`public${src.replace(".webp", ".jpg")}`), src).toBe(true);
    }
  });
  test("tem o vídeo enviado pelo dono, com capa local", () => {
    expect(videosFor(SLUG)).toEqual([{ id: "TBDEx7Ojhnw", title: "Esteiras transportadoras de roletes livres" }]);
    expect(videoThumb("TBDEx7Ojhnw")).toBe("/img/videos/TBDEx7Ojhnw.webp");
    expect(existsSync("public/img/videos/TBDEx7Ojhnw.webp")).toBe(true);
  });
});

describe("conteúdo próprio da esteira sem motor", () => {
  const own = unpoweredContent(SLUG);
  test("existe só para ela: as esteiras com motor continuam com o conteúdo de correia", () => {
    expect(own).toBeDefined();
    expect(unpoweredContent("esteira-transportadora-dalla")).toBeUndefined();
  });
  test("pontos da foto, erros, instalação, peças, dúvidas e manutenção não falam de motor, correia nem elétrica", () => {
    const { faq, ...resto } = own!.extras;
    // a única menção permitida é a pergunta que explica que ela NÃO usa motor
    const texto = JSON.stringify([own!.hotspots, resto, own!.maintenance, own!.specNote, own!.quoteText, faq.filter((f) => !/motor/i.test(f.q))]);
    expect(texto).not.toMatch(DE_ESTEIRA_COM_MOTOR);
  });
  test("responde se precisa de energia", () => {
    expect(own!.extras.faq.some((f) => /motor/i.test(f.q) && /^N[ãa]o\b/.test(f.a))).toBe(true);
  });
  test("tem 5 a 7 pontos na foto, dentro da imagem", () => {
    expect(own!.hotspots.length).toBeGreaterThanOrEqual(5);
    expect(own!.hotspots.length).toBeLessThanOrEqual(7);
    for (const h of own!.hotspots) {
      for (const v of [h.x, h.y]) expect(v > 2 && v < 98, h.title).toBe(true);
    }
  });
  test("texto sem travessão e sem checklist em PDF de máquina com motor", () => {
    expect(noDash(JSON.stringify(own))).toBe(true);
    expect(own!.maintenance.checklistPdf).toBeUndefined();
  });
});

describe("página publicada da esteira de roletes", () => {
  const page = () => readFileSync(`dist/produtos/${SLUG}.html`, "utf8");
  test("mostra o vídeo, as fotos e os pontos próprios", () => {
    const t = page();
    expect(t).toContain("TBDEx7Ojhnw");
    expect(t).toContain(`/img/produtos/${SLUG}/1.webp`);
    expect(t).toContain("Roletes em aço galvanizado");
    expect(t).toContain("Anatomia do equipamento");
  });
  test("não mostra nada de esteira com motor: anatomia, ferramentas, erros e instalação", () => {
    const t = page();
    for (const frase of ["Motor WEG", "Correia taliscada", "Largura de correia subdimensionada", "Motor trabalhando no limite", "Ponto elétrico na tensão correta", "Ferramentas da engenharia", "Comprimento, largura de correia e motorização", "checklist-manutencao-demakine.pdf"]) {
      expect(t, frase).not.toContain(frase);
    }
  });
  test("a galeria não se apresenta como giro 360: as fotos são de modelos diferentes", () => {
    expect(page()).not.toContain("todos os ângulos");
    expect(page()).not.toContain("360°");
    expect(page()).toContain(`/img/produtos/${SLUG}/10.webp`);
  });
  test("a Dalla, com motor, não muda", () => {
    const t = readFileSync("dist/produtos/esteira-transportadora-dalla.html", "utf8");
    for (const frase of ["Motor WEG", "Ferramentas da engenharia", "Largura de correia subdimensionada"]) expect(t, frase).toContain(frase);
  });
});
