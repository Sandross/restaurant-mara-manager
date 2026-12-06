import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from "react";
import { cartCount, cartReducer, cartTotalCents, type CartAction, type CartLine } from "./cart";

const KEY = "dona-mara:cart";

interface CartCtx {
  lines: CartLine[];
  dispatch: Dispatch<CartAction>;
  totalCents: number;
  count: number;
}
const Ctx = createContext<CartCtx | null>(null);

function load(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(cartReducer, undefined, load);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(lines)), [lines]);
  const value = useMemo(
    () => ({ lines, dispatch, totalCents: cartTotalCents(lines), count: cartCount(lines) }),
    [lines],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart(): CartCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart fora de CartProvider");
  return c;
}
