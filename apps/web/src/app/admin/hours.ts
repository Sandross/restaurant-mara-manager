import type { DayHours } from '../core/models';

export const DEFAULT_OPENS = '10:00';
export const DEFAULT_CLOSES = '14:00';
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Grade inicial: tudo fechado, com 10:00 às 14:00 pré-preenchido para quando o dia for aberto. */
export const emptyWeek = (): DayHours[] =>
  [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, open: false, opens: DEFAULT_OPENS, closes: DEFAULT_CLOSES }));

/** Completa a grade vinda da API (ou vazia) com os 7 dias, em ordem. */
export const normalizeWeek = (days: DayHours[]): DayHours[] =>
  emptyWeek().map((d) => {
    const found = days.find((x) => x.weekday === d.weekday);
    return found ? { ...found, opens: found.opens ?? d.opens, closes: found.closes ?? d.closes } : d;
  });

/** Erros por dia (índice = dia da semana) para a grade do formulário. */
export function weekErrors(days: DayHours[]): Record<number, string> {
  const errs: Record<number, string> = {};
  for (const d of days) {
    if (!d.open) continue;
    if (!d.opens || !d.closes || !HHMM.test(d.opens) || !HHMM.test(d.closes)) errs[d.weekday] = 'Informe o horário de abrir e de fechar.';
    else if (d.closes <= d.opens) errs[d.weekday] = 'O horário de fechar precisa ser depois do de abrir.';
  }
  return errs;
}

/** Texto curto do horário de um dia, ex.: "10:00 às 14:00" ou "Fechado". */
export const dayLabel = (d: DayHours | null | undefined) => (d?.open && d.opens && d.closes ? `${d.opens} às ${d.closes}` : 'Fechado');
