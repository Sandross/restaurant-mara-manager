import { describe, expect, it } from 'vitest';
import { dayLabel, emptyWeek, normalizeWeek, weekErrors } from './hours';

describe('horários de funcionamento', () => {
  it('grade inicial tem 7 dias fechados', () => {
    const w = emptyWeek();
    expect(w).toHaveLength(7);
    expect(w.every((d) => !d.open)).toBe(true);
  });
  it('normaliza mantendo os dias vindos da API e completando os que faltam', () => {
    const w = normalizeWeek([{ weekday: 2, open: true, opens: '09:00', closes: '15:00' }]);
    expect(w).toHaveLength(7);
    expect(w[2]).toMatchObject({ open: true, opens: '09:00', closes: '15:00' });
    expect(w[3].open).toBe(false);
  });
  it('dia fechado não gera erro', () => expect(weekErrors(emptyWeek())).toEqual({}));
  it('exige horários e fechar depois de abrir nos dias abertos', () => {
    const w = emptyWeek();
    w[1] = { weekday: 1, open: true, opens: '14:00', closes: '10:00' };
    w[2] = { weekday: 2, open: true, opens: null, closes: '10:00' };
    const errs = weekErrors(w);
    expect(errs[1]).toContain('depois');
    expect(errs[2]).toContain('abrir');
    expect(errs[3]).toBeUndefined();
  });
  it('mostra o horário do dia', () => {
    expect(dayLabel({ weekday: 1, open: true, opens: '10:00', closes: '14:00' })).toBe('10:00 às 14:00');
    expect(dayLabel({ weekday: 1, open: false, opens: null, closes: null })).toBe('Fechado');
    expect(dayLabel(null)).toBe('Fechado');
  });
});
