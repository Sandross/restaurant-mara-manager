import { describe, expect, it } from 'vitest';
import type { CartLine } from './cart';
import { buildOrderPayload, validateCheckout, type CheckoutForm } from './checkout';

const lines: CartLine[] = [{ menuItemId: 'uuid-1', name: 'Marmita G', priceCents: 2200, qty: 2 }];
const base: CheckoutForm = { name: 'João', phone: '(31) 99999-9999', type: 'DELIVERY', address: 'Rua X, 10, Riviera', notes: ' sem cebola ' };

describe('validação do checkout', () => {
  it('entrega sem endereço é bloqueada com erro no campo', () => {
    expect(validateCheckout({ ...base, address: '  ' }, lines).address).toMatch(/endereço/i);
  });
  it('retirada não exige endereço', () => {
    expect(validateCheckout({ ...base, type: 'PICKUP', address: '' }, lines)).toEqual({});
  });
  it('exige nome, telefone válido e carrinho', () => {
    const e = validateCheckout({ ...base, name: '', phone: '123' }, []);
    expect(Object.keys(e).sort()).toEqual(['cart', 'name', 'phone']);
  });
  it('formulário válido não tem erros', () => {
    expect(validateCheckout(base, lines)).toEqual({});
  });
});

describe('payload do pedido', () => {
  it('monta entrega conforme o contrato', () => {
    expect(buildOrderPayload(base, lines)).toEqual({
      customerName: 'João',
      customerPhone: '31999999999',
      type: 'DELIVERY',
      address: 'Rua X, 10, Riviera',
      notes: 'sem cebola',
      items: [{ menuItemId: 'uuid-1', qty: 2, notes: null }],
    });
  });
  it('retirada omite endereço e observação vazia', () => {
    const p = buildOrderPayload({ ...base, type: 'PICKUP', address: 'Rua Y', notes: '' }, lines);
    expect(p.address).toBeUndefined();
    expect(p.notes).toBeUndefined();
    expect(p.type).toBe('PICKUP');
  });
});
