import { describe, expect, it } from "vitest";
import { buildLeadCustomFields, buildNamedCustomFields } from "../src/lib/field-mapping";

describe("mapeamento dos campos da oportunidade", () => {
  it("mapeia campos do RD para campos de mesmo nome na Kommo", () => {
    const result = buildLeadCustomFields([
      { id: 10, name: "Mensagem", type: "textarea" },
      { id: 11, name: "UTM_SOURCE", type: "text" },
      {
        id: 12,
        name: "Interesse",
        type: "select",
        enums: [{ id: 1, value: "Consulta" }, { id: 2, value: "Exame" }],
      },
    ], {
      product: "AMEG",
      source: "RD Station",
      event: "ameg-geral",
      utmSource: "google",
      custom: { cf_mensagem: "Quero agendar", Interesse: "exame" },
    });

    expect(result.fields).toContainEqual({ field_id: 10, values: [{ value: "Quero agendar" }] });
    expect(result.fields).toContainEqual({ field_id: 11, values: [{ value: "google" }] });
    expect(result.fields).toContainEqual({ field_id: 12, values: [{ value: "Exame", enum_id: 2 }] });
  });

  it("gera aviso sem bloquear quando o campo não existe na Kommo", () => {
    const result = buildLeadCustomFields([], {
      product: "AMEG",
      source: "RD Station",
      event: "ameg-geral",
      custom: { cf_campo_inexistente: "x" },
    });
    expect(result.fields).toEqual([]);
    expect(result.warnings).toContain("Campo RD sem correspondente na Kommo: cf_campo_inexistente");
  });

  it("preenche o campo Curso com o nome do produto da rota", () => {
    const result = buildLeadCustomFields([{ id: 20, name: "Curso", type: "text" }], {
      product: "Pós Exemplo",
      source: "Landing Page",
      event: "lp-pos-exemplo",
      custom: {},
    });
    expect(result.fields).toContainEqual({ field_id: 20, values: [{ value: "Pós Exemplo" }] });
  });

  it("mapeia campos nomeados", () => {
    const result = buildNamedCustomFields([{ id: 1, name: "Cidade", type: "text" }], [
      { names: ["Cidade"], value: "Curitiba" },
    ]);
    expect(result.fields).toEqual([{ field_id: 1, values: [{ value: "Curitiba" }] }]);
  });
});

describe("robô da Leadster da Tempo Med", () => {
  const kommoFields = [
    { id: 1, name: "Operadora", type: "text" },
    { id: 2, name: "Pessoa Física ou Jurídica", type: "select", enums: [{ id: 11, value: "Pessoa Física" }, { id: 12, value: "Pessoa Jurídica" }] },
    { id: 3, name: "Quantas vidas", type: "text" },
  ];

  it.each([
    ["identificadores do RD", { cf_pessoa_fisica_ou_juridica: "Pessoa Jurídica", cf_quantas_vidas: "3" }],
    ["rótulos da Leadster", { "Pessoa Fisica ou Juridica": "Pessoa Jurídica", "Quantas vidas": "3" }],
  ])("mapeia as respostas pelos %s", (_label, custom) => {
    const result = buildLeadCustomFields(kommoFields, { product: "Tempo Med", source: "RD Station", event: "tempo-med", custom });
    expect(result.fields).toEqual([
      { field_id: 1, values: [{ value: "Tempo Med" }] },
      { field_id: 2, values: [{ value: "Pessoa Jurídica", enum_id: 12 }] },
      { field_id: 3, values: [{ value: "3" }] },
    ]);
  });
});
