import type { PublicMenuItem } from "../../lib/types";

export interface CartLine {
  menuItemId: string;
  name: string;
  priceCents: number;
  qty: number;
}
export type CartAction =
  | { type: "add"; item: Pick<PublicMenuItem, "id" | "name" | "priceCents"> }
  | { type: "setQty"; menuItemId: string; qty: number }
  | { type: "remove"; menuItemId: string }
  | { type: "clear" }
  | { type: "sync"; available: Pick<PublicMenuItem, "id" | "name" | "priceCents">[] };

export const MAX_QTY = 99;

export function cartReducer(state: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "add": {
      const found = state.find((l) => l.menuItemId === action.item.id);
      if (found) {
        return state.map((l) => (l === found ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l));
      }
      return [...state, { menuItemId: action.item.id, name: action.item.name, priceCents: action.item.priceCents, qty: 1 }];
    }
    case "setQty":
      if (action.qty <= 0) return state.filter((l) => l.menuItemId !== action.menuItemId);
      return state.map((l) =>
        l.menuItemId === action.menuItemId ? { ...l, qty: Math.min(MAX_QTY, action.qty) } : l,
      );
    case "remove":
      return state.filter((l) => l.menuItemId !== action.menuItemId);
    case "clear":
      return [];
    case "sync": {
      const byId = new Map(action.available.map((i) => [i.id, i]));
      return state
        .filter((l) => byId.has(l.menuItemId))
        .map((l) => ({ ...l, name: byId.get(l.menuItemId)!.name, priceCents: byId.get(l.menuItemId)!.priceCents }));
    }
  }
}

export const lineTotalCents = (l: CartLine) => l.priceCents * l.qty;
export const cartTotalCents = (lines: CartLine[]) => lines.reduce((s, l) => s + lineTotalCents(l), 0);
export const cartCount = (lines: CartLine[]) => lines.reduce((s, l) => s + l.qty, 0);
