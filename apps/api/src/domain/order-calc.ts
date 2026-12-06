import { DomainError } from './errors';

export interface MenuItemLite { id: string; name: string; priceCents: number; availableToday: boolean }
export interface OrderItemInput { menuItemId: string; qty: number; notes?: string | null }
export interface PricedLine { menuItemId: string; name: string; qty: number; unitPriceCents: number; notes: string | null }
export type OrderType = 'DELIVERY' | 'PICKUP';

export function priceOrder(
  input: { type: OrderType; address?: string | null; items: OrderItemInput[] },
  menu: MenuItemLite[],
): { lines: PricedLine[]; totalCents: number } {
  if (input.type === 'DELIVERY' && !input.address?.trim()) {
    throw new DomainError('address is required for DELIVERY');
  }
  if (!input.items?.length) throw new DomainError('items must not be empty');
  const byId = new Map(menu.map((m) => [m.id, m]));
  const lines: PricedLine[] = input.items.map((i) => {
    if (!Number.isInteger(i.qty) || i.qty <= 0) throw new DomainError('qty must be an integer greater than 0');
    const m = byId.get(i.menuItemId);
    if (!m) throw new DomainError(`menu item ${i.menuItemId} not found`);
    if (!m.availableToday) throw new DomainError(`menu item "${m.name}" is not available today`);
    return { menuItemId: m.id, name: m.name, qty: i.qty, unitPriceCents: m.priceCents, notes: i.notes ?? null };
  });
  const totalCents = lines.reduce((s, l) => s + l.qty * l.unitPriceCents, 0);
  return { lines, totalCents };
}
