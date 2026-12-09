import { describe, expect, it } from "vitest";
import { bucketFor, chooseResponsible, defaultDistribution, matchUser, parseDistribution, pickByWeight } from "../src/lib/distribution";

const users = [
  { id: 1, name: "Ana Souza", active: true },
  { id: 2, name: "Bruno Lima", active: true },
  { id: 3, name: "Cássia Costa", active: true },
  { id: 4, name: "Bruna Antiga", active: false },
];

const sample = parseDistribution("Ana:43,Bruno:43,Cássia:14");

describe("divisão dos leads por porcentagem", () => {
  it("sem KOMMO_DISTRIBUTION não há vendedor fixo", () => {
    expect(defaultDistribution).toBe("");
    expect(parseDistribution("")).toEqual([]);
  });

  it("sem divisão, não escolhe responsável (fica o padrão da Kommo / robôs)", () => {
    const result = chooseResponsible(users, "+5541999", [], 2);
    expect(result.user).toBeUndefined();
    expect(result.missing).toEqual([]);
    expect(result.kept).toBe(false);
  });

  it("lê a divisão informada", () => {
    expect(sample).toEqual([
      { name: "Ana", weight: 43 },
      { name: "Bruno", weight: 43 },
      { name: "Cássia", weight: 14 },
    ]);
  });

  it("encontra os usuários pelo primeiro nome, sem acento, ignorando inativos", () => {
    expect(matchUser(users, "Cassia")?.id).toBe(3);
    expect(matchUser(users, "Bruno")?.id).toBe(2);
    expect(matchUser(users, "Bruna")).toBeUndefined();
  });

  it("escolhe pela faixa de porcentagem", () => {
    expect(pickByWeight(sample, 10)?.name).toBe("Ana");
    expect(pickByWeight(sample, 50)?.name).toBe("Bruno");
    expect(pickByWeight(sample, 90)?.name).toBe("Cássia");
  });

  it("mantém o mesmo vendedor para o mesmo contato", () => {
    expect(bucketFor("+5541999990000")).toBe(bucketFor("+5541999990000"));
  });

  it("chega perto de 43/43/14 em muitos leads", () => {
    const count: Record<number, number> = {};
    for (let i = 0; i < 10000; i += 1) {
      const id = chooseResponsible(users, `+55419${String(10000000 + i * 7919)}`, sample).user!.id;
      count[id] = (count[id] ?? 0) + 1;
    }
    expect(count[1] / 10000).toBeGreaterThan(0.40);
    expect(count[1] / 10000).toBeLessThan(0.46);
    expect(count[2] / 10000).toBeGreaterThan(0.40);
    expect(count[2] / 10000).toBeLessThan(0.46);
    expect(count[3] / 10000).toBeGreaterThan(0.11);
    expect(count[3] / 10000).toBeLessThan(0.17);
  });

  it("mantém o vendedor que já atende o contato", () => {
    for (const owner of [1, 2, 3]) {
      const result = chooseResponsible(users, "+5541999", sample, owner);
      expect(result.user!.id).toBe(owner);
      expect(result.kept).toBe(true);
    }
  });

  it("sorteia quando o dono do contato não está na divisão", () => {
    const result = chooseResponsible(users, "+5541999", sample, 99);
    expect(result.kept).toBe(false);
    expect([1, 2, 3]).toContain(result.user!.id);
  });

  it("avisa quando um nome não existe na Kommo", () => {
    expect(chooseResponsible(users.slice(0, 2), "x", sample).missing).toEqual(["Cássia"]);
  });
});
