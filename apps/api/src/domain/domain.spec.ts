import { priceOrder } from './order-calc';
import { buildWhatsappMessage, buildWhatsappUrl, formatBRL } from './whatsapp';
import { allowedNext, assertTransition } from './order-status';
import { summarize } from './finance';
import { applyMovement, isLow } from './stock';
import { dayRange, todayBR } from './time';

const menu = [
  { id: 'a', name: 'Marmita G', priceCents: 2200, availableToday: true },
  { id: 'b', name: 'Suco', priceCents: 700, availableToday: true },
  { id: 'c', name: 'Feijoada', priceCents: 2800, availableToday: false },
];

describe('priceOrder', () => {
  it('soma qty * preco do servidor', () => {
    const r = priceOrder({ type: 'PICKUP', items: [{ menuItemId: 'a', qty: 2 }, { menuItemId: 'b', qty: 1 }] }, menu);
    expect(r.totalCents).toBe(5100);
    expect(r.lines[0]).toMatchObject({ name: 'Marmita G', unitPriceCents: 2200, qty: 2 });
  });
  it('DELIVERY exige endereco', () => {
    expect(() => priceOrder({ type: 'DELIVERY', address: '  ', items: [{ menuItemId: 'a', qty: 1 }] }, menu)).toThrow(/address/);
    expect(() => priceOrder({ type: 'DELIVERY', items: [{ menuItemId: 'a', qty: 1 }] }, menu)).toThrow(/address/);
  });
  it('PICKUP nao exige endereco', () => {
    expect(priceOrder({ type: 'PICKUP', items: [{ menuItemId: 'a', qty: 1 }] }, menu).totalCents).toBe(2200);
  });
  it('rejeita item indisponivel, inexistente, qty invalida e lista vazia', () => {
    const p = (items: any[]) => () => priceOrder({ type: 'PICKUP', items }, menu);
    expect(p([{ menuItemId: 'c', qty: 1 }])).toThrow(/not available/);
    expect(p([{ menuItemId: 'zzz', qty: 1 }])).toThrow(/not found/);
    expect(p([{ menuItemId: 'a', qty: 0 }])).toThrow(/qty/);
    expect(p([{ menuItemId: 'a', qty: -1 }])).toThrow(/qty/);
    expect(p([{ menuItemId: 'a', qty: 1.5 }])).toThrow(/qty/);
    expect(p([])).toThrow(/empty/);
  });
});

describe('whatsapp', () => {
  const lines = [{ menuItemId: 'a', name: 'Marmita G', qty: 2, unitPriceCents: 2200, notes: 'sem cebola' }];
  it('formata BRL', () => {
    expect(formatBRL(4400)).toBe('R$ 44,00');
    expect(formatBRL(5)).toBe('R$ 0,05');
    expect(formatBRL(123456)).toBe('R$ 1.234,56');
  });
  it('mensagem de entrega traz numero, itens, total e endereco', () => {
    const m = buildWhatsappMessage({ number: 42, customerName: 'Joao', type: 'DELIVERY', address: 'Rua X, 10', lines, totalCents: 4400 });
    expect(m).toContain('Pedido #42');
    expect(m).toContain('2x Marmita G - R$ 44,00 (sem cebola)');
    expect(m).toContain('Total: R$ 44,00');
    expect(m).toContain('Entrega: Rua X, 10');
  });
  it('mensagem de retirada', () => {
    const m = buildWhatsappMessage({ number: 1, customerName: 'Ana', type: 'PICKUP', lines, totalCents: 4400, notes: 'rapido' });
    expect(m).toContain('Retirada no local');
    expect(m).toContain('Obs: rapido');
  });
  it('url wa.me com texto codificado e numero so digitos', () => {
    const url = buildWhatsappUrl('+55 (31) 99999-0000', 'Oi & tchau\nok');
    expect(url).toBe('https://wa.me/5531999990000?text=Oi%20%26%20tchau%0Aok');
  });
});

describe('order status', () => {
  it('fluxo de entrega', () => {
    expect(() => assertTransition('DELIVERY', 'RECEIVED', 'PREPARING')).not.toThrow();
    expect(() => assertTransition('DELIVERY', 'PREPARING', 'OUT_FOR_DELIVERY')).not.toThrow();
    expect(() => assertTransition('DELIVERY', 'OUT_FOR_DELIVERY', 'DELIVERED')).not.toThrow();
  });
  it('retirada vai de PREPARING direto a DELIVERED', () => {
    expect(allowedNext('PICKUP', 'PREPARING')).toContain('DELIVERED');
    expect(allowedNext('PICKUP', 'PREPARING')).not.toContain('OUT_FOR_DELIVERY');
  });
  it('bloqueia pulos, retrocessos e saida de estados finais', () => {
    expect(() => assertTransition('DELIVERY', 'RECEIVED', 'DELIVERED')).toThrow(/cannot change/);
    expect(() => assertTransition('DELIVERY', 'PREPARING', 'RECEIVED')).toThrow();
    expect(() => assertTransition('DELIVERY', 'DELIVERED', 'CANCELED')).toThrow();
    expect(() => assertTransition('DELIVERY', 'CANCELED', 'PREPARING')).toThrow();
  });
  it('cancela de qualquer estado nao final', () => {
    for (const s of ['RECEIVED', 'PREPARING', 'OUT_FOR_DELIVERY'] as const) {
      expect(() => assertTransition('DELIVERY', s, 'CANCELED')).not.toThrow();
    }
  });
  it('erro de transicao e do tipo conflict', () => {
    try { assertTransition('DELIVERY', 'DELIVERED', 'PREPARING'); } catch (e: any) { expect(e.kind).toBe('conflict'); }
  });
});

describe('finance summary', () => {
  it('saldo = entradas - saidas', () => {
    expect(summarize([
      { type: 'INCOME', amountCents: 5000 }, { type: 'INCOME', amountCents: 2200 }, { type: 'EXPENSE', amountCents: 3000 },
    ])).toEqual({ incomeCents: 7200, expenseCents: 3000, balanceCents: 4200 });
  });
  it('vazio e zero e saldo pode ser negativo', () => {
    expect(summarize([])).toEqual({ incomeCents: 0, expenseCents: 0, balanceCents: 0 });
    expect(summarize([{ type: 'EXPENSE', amountCents: 100 }]).balanceCents).toBe(-100);
  });
});

describe('stock', () => {
  it('IN soma e OUT subtrai', () => {
    expect(applyMovement(10, 'IN', 2.5)).toBe(12.5);
    expect(applyMovement(10, 'OUT', 4)).toBe(6);
  });
  it('OUT acima do saldo falha; quantidade <= 0 falha', () => {
    expect(() => applyMovement(1, 'OUT', 1.001)).toThrow(/insufficient/);
    expect(applyMovement(1, 'OUT', 1)).toBe(0);
    expect(() => applyMovement(1, 'IN', 0)).toThrow();
    expect(() => applyMovement(1, 'IN', -2)).toThrow();
  });
  it('evita erro de ponto flutuante', () => {
    expect(applyMovement(0.1, 'IN', 0.2)).toBe(0.3);
  });
  it('low quando quantity <= min', () => {
    expect(isLow(5, 5)).toBe(true);
    expect(isLow(4.9, 5)).toBe(true);
    expect(isLow(5.1, 5)).toBe(false);
  });
});

describe('time', () => {
  it('dia local e 03:00Z a 03:00Z', () => {
    const { start, end } = dayRange('2026-12-06');
    expect(start.toISOString()).toBe('2026-12-06T03:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-07T03:00:00.000Z');
  });
  it('todayBR usa UTC-3', () => {
    expect(todayBR(new Date('2026-12-06T02:00:00Z'))).toBe('2026-12-05');
    expect(todayBR(new Date('2026-12-06T03:00:00Z'))).toBe('2026-12-06');
  });
});
