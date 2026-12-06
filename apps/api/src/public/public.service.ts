import { Inject, Injectable } from '@nestjs/common';
import { asc, inArray, eq, sql } from 'drizzle-orm';
import { env } from '../config/env';
import { Db, DB } from '../db/db';
import { menuItems, orderItems, orders } from '../db/schema';
import { priceOrder } from '../domain/order-calc';
import { todayBR } from '../domain/time';
import { buildWhatsappMessage, buildWhatsappUrl } from '../domain/whatsapp';
import { CreateOrderDto } from './public.dto';

@Injectable()
export class PublicService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async menu() {
    const cfg = env();
    const items = await this.db.select({
      id: menuItems.id, name: menuItems.name, description: menuItems.description,
      priceCents: menuItems.priceCents, photoUrl: menuItems.photoUrl,
    }).from(menuItems).where(eq(menuItems.availableToday, true)).orderBy(asc(menuItems.sortOrder), asc(menuItems.name));
    return {
      restaurant: { name: cfg.restaurantName, whatsappNumber: cfg.restaurantWhatsapp },
      date: todayBR(),
      isOpen: !cfg.menuForceClosed && items.length > 0,
      items,
    };
  }

  async createOrder(dto: CreateOrderDto) {
    const ids = [...new Set(dto.items.map((i) => i.menuItemId))];
    const menu = await this.db.select().from(menuItems).where(inArray(menuItems.id, ids));
    const { lines, totalCents } = priceOrder(dto, menu);
    const address = dto.type === 'DELIVERY' ? dto.address!.trim() : null;

    const order = await this.db.transaction(async (tx) => {
      const r = await tx.execute(sql`select nextval('order_number_seq')::int as n`);
      const number = (r.rows[0] as { n: number }).n;
      const [o] = await tx.insert(orders).values({
        number, customerName: dto.customerName.trim(), customerPhone: dto.customerPhone.trim(),
        type: dto.type, address, notes: dto.notes?.trim() || null, totalCents,
      }).returning();
      await tx.insert(orderItems).values(lines.map((l) => ({
        orderId: o.id, menuItemId: l.menuItemId, name: l.name, qty: l.qty, unitPriceCents: l.unitPriceCents, notes: l.notes,
      })));
      return o;
    });

    const text = buildWhatsappMessage({
      number: order.number, customerName: order.customerName, type: order.type,
      address, notes: order.notes, lines, totalCents,
    });
    return {
      orderId: order.id, number: order.number, totalCents,
      whatsappUrl: buildWhatsappUrl(env().restaurantWhatsapp, text),
    };
  }
}
