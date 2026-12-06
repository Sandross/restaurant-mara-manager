import { DayHours, isWithinHours, validateWeek } from './hours';

const week = (over: Partial<DayHours> = {}, day = 1): DayHours[] =>
  [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, open: true, opens: '10:00', closes: '14:00', ...(weekday === day ? over : {}) }));

describe('isWithinHours', () => {
  // 2026-12-07 é segunda-feira; 13:00 UTC = 10:00 em São Paulo
  it('sem grade configurada não limita', () => expect(isWithinHours([], new Date('2026-12-07T20:00:00Z'))).toBe(true));
  it('aceita dentro do intervalo (abre incluso, fecha excluso)', () => {
    expect(isWithinHours(week(), new Date('2026-12-07T13:00:00Z'))).toBe(true); // 10:00
    expect(isWithinHours(week(), new Date('2026-12-07T16:59:00Z'))).toBe(true); // 13:59
    expect(isWithinHours(week(), new Date('2026-12-07T17:00:00Z'))).toBe(false); // 14:00
    expect(isWithinHours(week(), new Date('2026-12-07T12:59:00Z'))).toBe(false); // 09:59
  });
  it('dia fechado nunca está aberto', () => expect(isWithinHours(week({ open: false }), new Date('2026-12-07T14:00:00Z'))).toBe(false));
  it('usa o dia da semana de São Paulo na virada do dia', () => {
    // 02:30 UTC de terça = 23:30 de segunda em SP
    expect(isWithinHours(week({ opens: '22:00', closes: '23:59' }), new Date('2026-12-08T02:30:00Z'))).toBe(true);
  });
});

describe('validateWeek', () => {
  it('aceita grade válida', () => expect(validateWeek(week())).toBeNull());
  it('exige 7 dias únicos', () => {
    expect(validateWeek(week().slice(0, 6))).not.toBeNull();
    expect(validateWeek(week().map((d) => ({ ...d, weekday: 0 })))).not.toBeNull();
  });
  it('exige horários válidos e fechar depois de abrir', () => {
    expect(validateWeek(week({ opens: null }))).not.toBeNull();
    expect(validateWeek(week({ opens: '9:00' }))).not.toBeNull();
    expect(validateWeek(week({ opens: '14:00', closes: '14:00' }))).not.toBeNull();
  });
  it('dia fechado não precisa de horários', () => expect(validateWeek(week({ open: false, opens: null, closes: null }))).toBeNull());
});
