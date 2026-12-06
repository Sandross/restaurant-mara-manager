import { Body, Controller, Delete, Get, HttpCode, Inject, Injectable, NotFoundException, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { and, desc, eq, gte, lt } from 'drizzle-orm';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { parseRange } from '../common/parse-range';
import { Db, DB } from '../db/db';
import { transactions } from '../db/schema';
import { summarize } from '../domain/finance';

export class RangeQuery {
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
}
export class CreateTransactionDto {
  @IsIn(['INCOME', 'EXPENSE']) type!: 'INCOME' | 'EXPENSE';
  @IsString() @MinLength(1) @MaxLength(200) description!: string;
  @IsInt() @Min(1) amountCents!: number;
  @IsOptional() @IsString() @MaxLength(60) category?: string;
  @IsISO8601() occurredAt!: string;
}

@Injectable()
export class FinanceService {
  constructor(@Inject(DB) private readonly db: Db) {}

  private where(q: RangeQuery) {
    const { from, to } = parseRange(q.from, q.to);
    return and(from ? gte(transactions.occurredAt, from) : undefined, to ? lt(transactions.occurredAt, to) : undefined);
  }
  list(q: RangeQuery) { return this.db.select().from(transactions).where(this.where(q)).orderBy(desc(transactions.occurredAt)); }
  async summary(q: RangeQuery) {
    return summarize(await this.db.select({ type: transactions.type, amountCents: transactions.amountCents }).from(transactions).where(this.where(q)));
  }
  async create(dto: CreateTransactionDto) {
    const [r] = await this.db.insert(transactions).values({ ...dto, occurredAt: new Date(dto.occurredAt) }).returning();
    return r;
  }
  async remove(id: string) {
    const r = await this.db.delete(transactions).where(eq(transactions.id, id)).returning({ id: transactions.id });
    if (!r.length) throw new NotFoundException('transaction not found');
  }
}

@Controller('admin/finance')
@UseGuards(AdminAuthGuard)
export class FinanceController {
  constructor(private readonly svc: FinanceService) {}
  @Get('transactions') list(@Query() q: RangeQuery) { return this.svc.list(q); }
  @Post('transactions') create(@Body() dto: CreateTransactionDto) { return this.svc.create(dto); }
  @Delete('transactions/:id') @HttpCode(204) remove(@Param('id', ParseUUIDPipe) id: string) { return this.svc.remove(id); }
  @Get('summary') summary(@Query() q: RangeQuery) { return this.svc.summary(q); }
}
