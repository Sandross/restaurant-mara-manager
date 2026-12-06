import { describe, expect, it } from 'vitest';
import { cartCount, cartReducer, cartTotalCents, type CartLine } from './cart';

const g = { id: 'a', name: 'Marmita G', priceCents: 2200 };
const s = { id: 'b', name: 'Suco', priceCents: 700 };

describe('carrinho', () => {
  it('adiciona item novo com qty 1 e incrementa ao repetir', () => {
    let st: CartLine[] = [];
    st = cartReducer(st, { type: 'add', item: g });
    expect(st).toEqual([{ menuItemId: 'a', name: 'Marmita G', priceCents: 2200, qty: 1 }]);
    st = cartReducer(st, { type: 'add', item: g });
    expect(st[0]?.qty).toBe(2);
  });
  it('calcula total em centavos e contagem', () => {
    let st: CartLine[] = [];
    st = cartReducer(st, { type: 'add', item: g });
    st = cartReducer(st, { type: 'add', item: g });
    st = cartReducer(st, { type: 'add', item: s });
    expect(cartTotalCents(st)).toBe(5100);
    expect(cartCount(st)).toBe(3);
  });
  it('setQty 0 remove; setQty altera quantidade', () => {
    let st = cartReducer([], { type: 'add', item: g });
    st = cartReducer(st, { type: 'setQty', menuItemId: 'a', qty: 4 });
    expect(st[0]?.qty).toBe(4);
    st = cartReducer(st, { type: 'setQty', menuItemId: 'a', qty: 0 });
    expect(st).toEqual([]);
  });
  it('remove e clear', () => {
    let st = cartReducer([], { type: 'add', item: g });
    st = cartReducer(st, { type: 'add', item: s });
    st = cartReducer(st, { type: 'remove', menuItemId: 'a' });
    expect(st.map((l) => l.menuItemId)).toEqual(['b']);
    expect(cartReducer(st, { type: 'clear' })).toEqual([]);
  });
  it('sync descarta itens indisponíveis e atualiza preço', () => {
    let st = cartReducer([], { type: 'add', item: g });
    st = cartReducer(st, { type: 'add', item: s });
    st = cartReducer(st, { type: 'sync', available: [{ ...g, priceCents: 2400 }] });
    expect(st).toHaveLength(1);
    expect(st[0]?.priceCents).toBe(2400);
  });
});
