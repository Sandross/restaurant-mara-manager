const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Formata centavos como "R$ 22,00". */
export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}

/** Converte texto digitado ("22,50" ou "22.5") em centavos; NaN se inválido. */
export function parseToCents(input: string): number {
  const n = Number(input.trim().replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return NaN;
  return Math.round(n * 100);
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}
