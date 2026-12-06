import { Controller, Get, Inject, Logger, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { sql } from 'drizzle-orm';
import { Db, DB } from './db/db';

const DB_TIMEOUT_MS = 3000;

/** Verificação de disponibilidade (monitoramento): a API responde e o banco está acessível (com limite de tempo). */
@Controller('health')
@UseGuards(ThrottlerGuard)
export class HealthController {
  private readonly log = new Logger(HealthController.name);
  constructor(@Inject(DB) private readonly db: Db) {}

  @Get()
  async check() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        this.db.execute(sql`select 1`),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('db timeout')), DB_TIMEOUT_MS); }),
      ]);
    } catch (e) {
      this.log.error(`health check falhou: ${(e as Error).message}`);
      throw new ServiceUnavailableException({ status: 'down', db: 'down' });
    } finally {
      clearTimeout(timer);
    }
    return { status: 'ok', db: 'up', time: new Date().toISOString() };
  }
}
