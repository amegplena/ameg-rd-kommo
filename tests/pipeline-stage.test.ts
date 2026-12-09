import { describe, expect, it } from "vitest";
import { pickEntryStage } from "../src/lib/kommo";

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

  it("com nome, procura a etapa pelo nome (sem acento/maiúscula)", () => {
    expect(pickEntryStage(statuses, "qualificacao")?.id).toBe(300);
    expect(pickEntryStage(statuses, "Inexistente")).toBeUndefined();
  });

  it("funil só com etapas fechadas e de entrada não tem etapa", () => {
    expect(pickEntryStage(statuses.filter((s) => s.type === 1))).toBeUndefined();
  });
});
