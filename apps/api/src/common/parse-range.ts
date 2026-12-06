import { BadRequestException } from '@nestjs/common';
import { dayRange } from '../domain/time';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** from/to: YYYY-MM-DD (dia local, inclusivo) ou ISO-8601. Retorna [from, toExclusive). */
export function parseRange(from?: string, to?: string): { from?: Date; to?: Date } {
  const parse = (v: string, edge: 'start' | 'end'): Date => {
    if (DATE_ONLY.test(v)) {
      const r = dayRange(v);
      return edge === 'start' ? r.start : r.end;
    }
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) throw new BadRequestException(`invalid date: ${v}`);
    return d;
  };
  return { from: from ? parse(from, 'start') : undefined, to: to ? parse(to, 'end') : undefined };
}
