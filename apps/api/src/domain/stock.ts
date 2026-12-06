import { DomainError } from './errors';

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function applyMovement(current: number, type: 'IN' | 'OUT', quantity: number): number {
  if (!(quantity > 0)) throw new DomainError('quantity must be greater than 0');
  const next = round3(type === 'IN' ? current + quantity : current - quantity);
  if (next < 0) throw new DomainError('insufficient stock for this movement');
  return next;
}

export const isLow = (quantity: number, minQuantity: number) => quantity <= minQuantity;
