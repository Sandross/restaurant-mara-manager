import { minutesBR, weekdayBR } from './time';

export interface DayHours {
  weekday: number; // 0 = domingo ... 6 = sábado
  open: boolean;
  opens: string | null; // 'HH:MM'
  closes: string | null; // 'HH:MM'
}

export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

/** Mensagem de erro (ou null) para a grade semanal: 7 dias únicos; dia aberto precisa de horários com fechar > abrir. */
export function validateWeek(days: DayHours[]): string | null {
  if (days.length !== 7 || new Set(days.map((d) => d.weekday)).size !== 7) return 'Informe os 7 dias da semana, sem repetir.';
  for (const d of days) {
    if (!d.open) continue;
    if (!d.opens || !d.closes || !HHMM.test(d.opens) || !HHMM.test(d.closes)) return 'Informe os horários de abrir e fechar no formato HH:MM.';
    if (toMinutes(d.closes) <= toMinutes(d.opens)) return 'O horário de fechar precisa ser depois do horário de abrir.';
  }
  return null;
}

/** Sem grade configurada (lista vazia) o restaurante não é limitado por horário. */
export function isWithinHours(days: DayHours[], now = new Date()): boolean {
  if (days.length === 0) return true;
  const today = days.find((d) => d.weekday === weekdayBR(now));
  if (!today || !today.open || !today.opens || !today.closes) return false;
  const m = minutesBR(now);
  return m >= toMinutes(today.opens) && m < toMinutes(today.closes);
}
