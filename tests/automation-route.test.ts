import { describe, expect, it } from "vitest";
import { findRoute, lpRouteFromText, routeForEvent } from "../src/config/products";

describe("rotas da AMEG", () => {
  it("envia a rota geral para o funil e a etapa de entrada da AMEG", () => {
    expect(routeForEvent("ameg-geral")).toMatchObject({
      product: "AMEG",
      source: "RD Station",
      tags: ["RD", "AMEG"],
    });
  });

  it.each([
    ["tempo-med", ["RD", "Tempo Med"]],
    ["tempo-med-ameg", ["RD", "Tempo Med", "RD AMEG"]],
  ])("automação %s manda o lead para o Tempo Med", (event, tags) => {
    expect(routeForEvent(event)).toMatchObject({ product: "Tempo Med", source: "RD Station", tags });
  });

  it("conversão não reconhecida vai para a rota ameg-geral (nenhum lead se perde)", () => {
    expect(findRoute("[FORM] - Formulário desconhecido")).toBeUndefined();
    expect(routeForEvent("[FORM] - Formulário desconhecido")).toMatchObject({
      product: "AMEG",
      source: "RD Station",
      tags: ["RD", "AMEG"],
    });
  });

  it("usa o Funil Tempo Med / NOVOS LEADS RD sem as variáveis", () => {
    const route = routeForEvent("ameg-geral");
    expect(route.pipelineName).toBe(process.env.KOMMO_PIPELINE_NAME || "Funil Tempo Med");
    expect(route.stageName).toBe(process.env.KOMMO_ENTRY_STAGE_NAME?.trim() || "NOVOS LEADS RD");
  });
});

describe("cursos por palavra-chave e modalidade (para quando os cursos chegarem)", () => {
  const courses = [
    { product: "Pós Exemplo", words: ["exemplo"] },
    { product: "MBA Só EAD", words: ["mba so ead", "mba teste"], onlyModality: "EAD" as const },
  ];

  it.each([
    ["pos-exemplo-presencial", "Pós Exemplo", "Presencial"],
    ["pos-exemplo-ead", "Pós Exemplo", "EAD"],
    ["Pós Exemplo - Presencial", "Pós Exemplo", "Presencial"],
    ["LP Pós Exemplo (EAD)", "Pós Exemplo", "EAD"],
    ["mba-teste", "MBA Só EAD", "EAD"],
  ])("%s vira %s / %s", (event, product, modality) => {
    expect(lpRouteFromText(event, courses)).toMatchObject({
      product,
      modality,
      source: "Landing Page",
      tags: [product, modality],
    });
  });

  it("sem modalidade no nome, fica só com a tag do curso", () => {
    const route = lpRouteFromText("Pós Exemplo", courses);
    expect(route?.modality).toBeUndefined();
    expect(route?.tags).toEqual(["Pós Exemplo"]);
  });

  it("não confunde 'ead' dentro de outra palavra", () => {
    expect(lpRouteFromText("pos-exemplo-leads", courses)?.modality).toBeUndefined();
  });

  it("não reconhece nada enquanto a lista de cursos estiver vazia", () => {
    expect(lpRouteFromText("pos-exemplo-ead")).toBeUndefined();
  });
});
