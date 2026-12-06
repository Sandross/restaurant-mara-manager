export const WEEKDAY_LONG = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** Dia da semana (0 = domingo) na data/hora informada, no fuso do navegador (a equipe está em Betim). */
export const todayWeekday = (d = new Date()) => d.getDay();

/** Alterna um dia na lista, mantendo-a ordenada e sem repetição. */
export function toggleWeekday(days: number[], day: number): number[] {
  return days.includes(day) ? days.filter((x) => x !== day) : [...days, day].sort((a, b) => a - b);
}

/** Texto curto para exibir os dias programados de um prato. */
export function weekdaysLabel(days: number[]): string {
  if (days.length === 0) return 'Sem dia programado';
  if (days.length === 7) return 'Todos os dias';
  return days.map((d) => WEEKDAY_SHORT[d]).join(', ');
}
