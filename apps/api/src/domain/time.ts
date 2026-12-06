const OFFSET_H = 3; // America/Sao_Paulo (UTC-3, sem horario de verao desde 2019)

export function todayBR(now = new Date()): string {
  return new Date(now.getTime() - OFFSET_H * 3600_000).toISOString().slice(0, 10);
}

/** [start, end) em UTC para o dia local YYYY-MM-DD */
export function dayRange(date: string): { start: Date; end: Date } {
  const start = new Date(`${date}T00:00:00.000Z`);
  start.setUTCHours(OFFSET_H);
  return { start, end: new Date(start.getTime() + 24 * 3600_000) };
}

/** Dia da semana (0 = domingo ... 6 = sábado) no fuso de São Paulo. */
export function weekdayBR(now = new Date()): number {
  return new Date(now.getTime() - OFFSET_H * 3600_000).getUTCDay();
}

export const WEEKDAY_PT = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

/** Minutos desde 00:00 no fuso de São Paulo. */
export function minutesBR(now = new Date()): number {
  const d = new Date(now.getTime() - OFFSET_H * 3600_000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}
