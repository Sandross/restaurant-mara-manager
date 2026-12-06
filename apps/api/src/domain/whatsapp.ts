import { PricedLine, OrderType } from './order-calc';

export function formatBRL(cents: number): string {
  const reais = Math.floor(cents / 100);
  const c = String(cents % 100).padStart(2, '0');
  return `R$ ${reais.toLocaleString('pt-BR')},${c}`;
}

export function buildWhatsappMessage(o: {
  number: number; customerName: string; type: OrderType; address?: string | null;
  notes?: string | null; lines: PricedLine[]; totalCents: number;
}): string {
  const out: string[] = [`*Pedido #${o.number}* - Dona Mara`, `Cliente: ${o.customerName}`, ''];
  for (const l of o.lines) {
    out.push(`${l.qty}x ${l.name} - ${formatBRL(l.qty * l.unitPriceCents)}${l.notes ? ` (${l.notes})` : ''}`);
  }
  out.push('', `*Total: ${formatBRL(o.totalCents)}*`, '');
  out.push(o.type === 'DELIVERY' ? `Entrega: ${o.address}` : 'Retirada no local');
  if (o.notes) out.push(`Obs: ${o.notes}`);
  return out.join('\n');
}

export function buildWhatsappUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
