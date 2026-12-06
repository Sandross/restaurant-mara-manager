import { Injectable, computed, effect, signal } from '@angular/core';
import { CartAction, CartLine, cartCount, cartReducer, cartTotalCents } from './cart';

export const CART_KEY = 'dona-mara:cart';

function load(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) ?? '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

/** Carrinho como signal, persistido em localStorage. */
@Injectable({ providedIn: 'root' })
export class CartStore {
  readonly lines = signal<CartLine[]>(load());
  readonly totalCents = computed(() => cartTotalCents(this.lines()));
  readonly count = computed(() => cartCount(this.lines()));

  constructor() {
    effect(() => localStorage.setItem(CART_KEY, JSON.stringify(this.lines())));
  }

  dispatch(action: CartAction): void {
    this.lines.update((s) => cartReducer(s, action));
  }
  qtyOf(id: string): number {
    return this.lines().find((l) => l.menuItemId === id)?.qty ?? 0;
  }
}
