import { describe, expect, it } from "vitest";
import { formatCents, parseToCents } from "./money";

describe("dinheiro", () => {
  it("formata centavos em reais", () => {
    expect(formatCents(2200).replace(/\s/g, " ")).toBe("R$ 22,00");
  });
  it("converte texto em centavos", () => {
    expect(parseToCents("22,50")).toBe(2250);
    expect(parseToCents("1.200,00")).toBe(120000);
    expect(parseToCents("abc")).toBeNaN();
  });
});
