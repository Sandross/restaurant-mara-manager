import { describe, expect, it } from 'vitest';
import { centsToInput, formatCents, parseToCents } from './money';

describe('dinheiro', () => {
  it('formata centavos em reais', () => {
    expect(formatCents(2200).replace(/\s/g, ' ')).toBe('R$ 22,00');
    expect(formatCents(5).replace(/\s/g, ' ')).toBe('R$ 0,05');
  });
  it('converte texto em centavos', () => {
    expect(parseToCents('22,50')).toBe(2250);
    expect(parseToCents('1.234,56')).toBe(123456);
    expect(parseToCents('22.5')).toBe(2250);
    expect(parseToCents('22.50')).toBe(2250);
    expect(parseToCents('1.234')).toBe(123400);
    expect(parseToCents('abc')).toBeNaN();
    expect(parseToCents('-1')).toBeNaN();
  });
  it('centavos para campo de texto', () => {
    expect(centsToInput(2250)).toBe('22,50');
  });
});
