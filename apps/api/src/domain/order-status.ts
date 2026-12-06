import { DomainError } from './errors';
import { OrderType } from './order-calc';

export type OrderStatus = 'RECEIVED' | 'PREPARING' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELED';

export function allowedNext(type: OrderType, from: OrderStatus): OrderStatus[] {
  switch (from) {
    case 'RECEIVED': return ['PREPARING', 'CANCELED'];
    case 'PREPARING': return type === 'DELIVERY' ? ['OUT_FOR_DELIVERY', 'CANCELED'] : ['DELIVERED', 'CANCELED'];
    case 'OUT_FOR_DELIVERY': return ['DELIVERED', 'CANCELED'];
    default: return [];
  }
}

export function assertTransition(type: OrderType, from: OrderStatus, to: OrderStatus): void {
  if (!allowedNext(type, from).includes(to)) {
    throw new DomainError(`cannot change status from ${from} to ${to}`, 'conflict');
  }
}
