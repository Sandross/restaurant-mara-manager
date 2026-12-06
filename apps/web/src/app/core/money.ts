const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Formata centavos como "R$ 22,00". */
export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}

/**
 * Converte texto digitado em centavos; NaN se inválido.
 * Aceita "22,50", "1.234,56" (padrão pt-BR) e "22.5" / "22.50" (ponto como decimal).
 * Com ponto e sem vírgula, 1 ou 2 dígitos depois do ponto são decimais; 3 dígitos são milhar ("1.234" = 1234).
 */
export function parseToCents(input: string): number {
  const raw = input.trim();
  let normalized: string;
  if (raw.includes(",")) {
    normalized = raw.replace(/\./g, "").replace(",", ".");
  } else if (/^\d+\.\d{1,2}$/.test(raw)) {
    normalized = raw;
  } else {
    normalized = raw.replace(/\./g, "");
  }
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return NaN;
  return Math.round(n * 100);
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}
