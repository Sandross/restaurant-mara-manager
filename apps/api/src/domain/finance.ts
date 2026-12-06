export interface TxLite { type: 'INCOME' | 'EXPENSE'; amountCents: number }

export function summarize(txs: TxLite[]) {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const t of txs) {
    if (t.type === 'INCOME') incomeCents += t.amountCents;
    else expenseCents += t.amountCents;
  }
  return { incomeCents, expenseCents, balanceCents: incomeCents - expenseCents };
}
