import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { CART_KEY, CartStore } from './cart.store';

const g = { id: 'a', name: 'Marmita G', priceCents: 2200 };
const s = { id: 'b', name: 'Suco', priceCents: 700 };

describe('CartStore (signals + localStorage)', () => {
  beforeEach(() => localStorage.clear());

  it('calcula total e contagem com signals', () => {
    const store = TestBed.inject(CartStore);
    store.dispatch({ type: 'add', item: g });
    store.dispatch({ type: 'add', item: g });
    store.dispatch({ type: 'add', item: s });
    expect(store.totalCents()).toBe(5100);
    expect(store.count()).toBe(3);
    expect(store.qtyOf('a')).toBe(2);
  });

  it('persiste no localStorage e restaura em nova instância', () => {
    const store = TestBed.inject(CartStore);
    store.dispatch({ type: 'add', item: g });
    TestBed.tick();
    expect(JSON.parse(localStorage.getItem(CART_KEY)!)).toEqual([{ menuItemId: 'a', name: 'Marmita G', priceCents: 2200, qty: 1 }]);

    TestBed.resetTestingModule();
    const restored = TestBed.inject(CartStore);
    expect(restored.count()).toBe(1);
    expect(restored.totalCents()).toBe(2200);
  });

  it('ignora lixo no localStorage', () => {
    localStorage.setItem(CART_KEY, '{nao-e-json');
    expect(TestBed.inject(CartStore).lines()).toEqual([]);
  });
});
