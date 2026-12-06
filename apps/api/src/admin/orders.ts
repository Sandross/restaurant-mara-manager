import {
  Body, Controller, Get, Inject, Injectable, NotFoundException, Param, ParseUUIDPipe, Patch, Query, UseGuards,
} from '@nestjs/common';
import { and, desc, eq, gte, inArray, lt } from 'drizzle-orm';
import { IsIn, IsOptional, Matches } from 'class-validator';
import { AdminAuthGuard } from '../auth/admin-auth.guard';
import { Db, DB } from '../db/db';
import { orderItems, orders, transactions } from '../db/schema';
import { assertTransition, OrderStatus } from '../domain/order-status';
import { dayRange, todayBR } from '../domain/time';
import { formatBRL } from '../domain/whatsapp';

const STATUSES = ['RECEIVED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELED'] as const;

export class ListOrdersQuery {
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' }) date?: string;
  @IsOptional() @IsIn(STATUSES) status?: OrderStatus;
}
export class UpdateStatusDto { @IsIn(STATUSES) status!: OrderStatus; }
export class UpdatePaymentDto {
  @IsIn(['PENDING', 'PAID']) paymentStatus!: 'PENDING' | 'PAID';
  @IsOptional() @IsIn(['CASH', 'PIX', 'CARD', 'OTHER']) paymentMethod?: 'CASH' | 'PIX' | 'CARD' | 'OTHER';
}

@Injectable()
export class AdminOrdersService {
  constructor(@Inject(DB) private readonly db: Db) {}

  private async hydrate(rows: (typeof orders.$inferSelect)[]) {
    if (!rows.length) return [];
    const items = await this.db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((r) => r.id)));
    return rows.map((o) => ({
      ...o,
      items: items.filter((i) => i.orderId === o.id).map((i) => ({ name: i.name, qty: i.qty, unitPriceCents: i.unitPriceCents, notes: i.notes })),
    }));
  }

  async list(q: ListOrdersQuery) {
    const { start, end } = dayRange(q.date ?? todayBR());
    const where = and(gte(orders.createdAt, start), lt(orders.createdAt, end), q.status ? eq(orders.status, q.status) : undefined);
    return this.hydrate(await this.db.select().from(orders).where(where).orderBy(desc(orders.createdAt)));
  }

  private async getOrder(id: string) {
    const [o] = await this.db.select().from(orders).where(eq(orders.id, id));
    if (!o) throw new NotFoundException('order not found');
    return o;
  }

  async updateStatus(id: string, status: OrderStatus) {
    const o = await this.getOrder(id);
    assertTransition(o.type, o.status, status);
    const [u] = await this.db.update(orders).set({ status }).where(eq(orders.id, id)).returning();
    return (await this.hydrate([u]))[0];
  }

  /** PAID => 1 INCOME no financeiro (unico por pedido); volta a PENDING => remove. */
  async updatePayment(id: string, dto: UpdatePaymentDto) {
    const o = await this.getOrder(id);
    const u = await this.db.transaction(async (tx) => {
      const [u] = await tx.update(orders).set({
        paymentStatus: dto.paymentStatus,
        ...(dto.paymentMethod ? { paymentMethod: dto.paymentMethod } : {}),
      }).where(eq(orders.id, id)).returning();
      if (dto.paymentStatus === 'PAID') {
        await tx.insert(transactions).values({
          type: 'INCOME', description: `Pedido #${o.number} (${formatBRL(o.totalCents)})`, amountCents: o.totalCents,
          category: 'Vendas', occurredAt: new Date(), orderId: id,
        }).onConflictDoNothing({ target: transactions.orderId });
      } else {
        await tx.delete(transactions).where(eq(transactions.orderId, id));
      }
      return u;
    });
    return (await this.hydrate([u]))[0];
  }
}

@Controller('admin/orders')
@UseGuards(AdminAuthGuard)
export class AdminOrdersController {
  constructor(private readonly svc: AdminOrdersService) {}
  @Get() list(@Query() q: ListOrdersQuery) { return this.svc.list(q); }
  @Patch(':id/status') status(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStatusDto) { return this.svc.updateStatus(id, dto.status); }
  @Patch(':id/payment') payment(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePaymentDto) { return this.svc.updatePayment(id, dto); }
}
