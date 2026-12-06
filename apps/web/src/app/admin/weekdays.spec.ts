import { describe, expect, it } from 'vitest';
import { toggleWeekday, todayWeekday, weekdaysLabel } from './weekdays';

describe('dias da semana do cardápio', () => {
  it('liga e desliga um dia mantendo a lista ordenada e sem repetição', () => {
    expect(toggleWeekday([1, 3], 2)).toEqual([1, 2, 3]);
    expect(toggleWeekday([1, 2, 3], 2)).toEqual([1, 3]);
    expect(toggleWeekday([], 0)).toEqual([0]);
  });
  it('descreve os dias programados em texto', () => {
    expect(weekdaysLabel([])).toBe('Sem dia programado');
    expect(weekdaysLabel([1, 3])).toBe('Seg, Qua');
    expect(weekdaysLabel([0, 1, 2, 3, 4, 5, 6])).toBe('Todos os dias');
  });
  it('0 é domingo e 6 é sábado', () => {
    expect(todayWeekday(new Date(2026, 11, 6))).toBe(0);
    expect(todayWeekday(new Date(2026, 11, 12))).toBe(6);
  });
});
