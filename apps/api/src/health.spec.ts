import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';
import { weekdayBR } from './domain/time';

const controller = (execute: () => Promise<unknown>) => new HealthController({ execute } as never);

describe('HealthController', () => {
  it('responde ok quando o banco responde', async () => {
    await expect(controller(async () => [{ '?column?': 1 }]).check()).resolves.toMatchObject({ status: 'ok', db: 'up' });
  });
  it('responde 503 quando o banco falha', async () => {
    await expect(controller(async () => { throw new Error('conexão recusada'); }).check()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
  it('responde 503 quando o banco trava além do limite de tempo', async () => {
    jest.useFakeTimers();
    const pending = controller(() => new Promise(() => {})).check();
    const assertion = expect(pending).rejects.toBeInstanceOf(ServiceUnavailableException);
    await jest.advanceTimersByTimeAsync(3001);
    await assertion;
    jest.useRealTimers();
  });
});

describe('weekdayBR (UTC-3)', () => {
  it('vira o dia às 03:00 UTC', () => {
    expect(weekdayBR(new Date('2026-12-06T02:59:59Z'))).toBe(6); // sábado 23:59 em SP
    expect(weekdayBR(new Date('2026-12-06T03:00:00Z'))).toBe(0); // domingo 00:00 em SP
    expect(weekdayBR(new Date('2026-12-07T03:00:00Z'))).toBe(1); // segunda
  });
});
