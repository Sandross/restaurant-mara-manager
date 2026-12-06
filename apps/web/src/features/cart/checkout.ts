import type { CreateOrderPayload, OrderType } from "../../lib/types";
import type { CartLine } from "./cart";

export interface CheckoutForm {
  name: string;
  phone: string;
  type: OrderType;
  address: string;
  notes: string;
}
export type CheckoutErrors = Partial<Record<"name" | "phone" | "address" | "cart", string>>;

export const digitsOnly = (s: string) => s.replace(/\D/g, "");

export function validateCheckout(form: CheckoutForm, lines: CartLine[]): CheckoutErrors {
  const errors: CheckoutErrors = {};
  if (lines.length === 0) errors.cart = "Seu carrinho está vazio. Escolha pelo menos um item.";
  if (form.name.trim().length < 2) errors.name = "Informe seu nome.";
  const phone = digitsOnly(form.phone);
  if (phone.length < 10 || phone.length > 11) {
    errors.phone = "Informe o telefone com DDD, por exemplo 31 99999-9999.";
  }
  if (form.type === "DELIVERY" && form.address.trim().length < 5) {
    errors.address = "Informe o endereço completo para a entrega (rua, número e bairro).";
  }
  return errors;
}

export function buildOrderPayload(form: CheckoutForm, lines: CartLine[]): CreateOrderPayload {
  const payload: CreateOrderPayload = {
    customerName: form.name.trim(),
    customerPhone: digitsOnly(form.phone),
    type: form.type,
    items: lines.map((l) => ({ menuItemId: l.menuItemId, qty: l.qty, notes: null })),
  };
  if (form.type === "DELIVERY") payload.address = form.address.trim();
  const notes = form.notes.trim();
  if (notes) payload.notes = notes;
  return payload;
}
