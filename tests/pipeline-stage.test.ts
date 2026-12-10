import { describe, expect, it } from "vitest";
import { pickEntryStage, pickPipeline } from "../src/lib/kommo";

const statuses = [
  { id: 143, name: "Closed - lost", sort: 10000, type: 1 },
  { id: 142, name: "Closed - won", sort: 10000, type: 1 },
  { id: 300, name: "Qualificação", sort: 30, type: 0 },
  { id: 100, name: "Incoming leads", sort: 10, type: 1 },
  { id: 200, name: "Novo lead", sort: 20, type: 0 },
];

describe("etapa de entrada do funil", () => {
  it("sem nome, usa a primeira etapa por ordem, sem Incoming leads nem fechadas", () => {
    expect(pickEntryStage(statuses)?.id).toBe(200);
    expect(pickEntryStage(statuses, "  ")?.id).toBe(200);
  });

  it("com nome inexistente, cai na primeira etapa", () => {
    expect(pickEntryStage(statuses, "Outra")?.id).toBe(200);
  });

  it("com nome, procura a etapa pelo nome (sem acento/maiúscula)", () => {
    expect(pickEntryStage(statuses, "qualificacao")?.id).toBe(300);
    expect(pickEntryStage(statuses, "Inexistente")?.id).toBe(200);
  });

  it("funil só com etapas fechadas e de entrada não tem etapa", () => {
    expect(pickEntryStage(statuses.filter((s) => s.type === 1))).toBeUndefined();
  });
});

describe("funil pelo nome", () => {
  const pipelines = [{ name: "Funil Tempo Med" }, { name: "Funil Outro" }];

  it("acha pelo nome exato ou pelo nome sem 'Funil'", () => {
    expect(pickPipeline(pipelines, "Funil Tempo Med")?.name).toBe("Funil Tempo Med");
    expect(pickPipeline(pipelines, "tempo med")?.name).toBe("Funil Tempo Med");
  });

  it("não escolhe quando o nome é ambíguo ou não existe", () => {
    expect(pickPipeline(pipelines, "Funil")).toBeUndefined();
    expect(pickPipeline(pipelines, "Inexistente")).toBeUndefined();
  });
});
