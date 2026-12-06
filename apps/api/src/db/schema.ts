import { sql } from 'drizzle-orm';
import {
  boolean, date, index, integer, numeric, pgEnum, pgSequence, pgTable, text, timestamp, uuid,
} from 'drizzle-orm/pg-core';

export const orderTypeEnum = pgEnum('order_type', ['DELIVERY', 'PICKUP']);
export const orderStatusEnum = pgEnum('order_status', [
  'RECEIVED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELED',
]);
export const paymentStatusEnum = pgEnum('payment_status', ['PENDING', 'PAID']);
export const paymentMethodEnum = pgEnum('payment_method', ['CASH', 'PIX', 'CARD', 'OTHER']);
export const txTypeEnum = pgEnum('tx_type', ['INCOME', 'EXPENSE']);
export const stockMovementTypeEnum = pgEnum('stock_movement_type', ['IN', 'OUT']);

export const orderNumberSeq = pgSequence('order_number_seq', { startWith: 1 });

export const menuItems = pgTable('menu_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  priceCents: integer('price_cents').notNull(),
  photoUrl: text('photo_url'),
  availableToday: boolean('available_today').notNull().default(false),
  /** Dias da semana (0 = domingo ... 6 = sábado) em que o prato entra no cardápio ao "montar o cardápio do dia". */
  weekdays: integer('weekdays').array().notNull().default(sql`'{}'::integer[]`),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Horário de funcionamento por dia da semana (0 = domingo ... 6 = sábado). Sem linhas = sem restrição de horário. */
export const businessHours = pgTable('business_hours', {
  weekday: integer('weekday').primaryKey(),
  open: boolean('open').notNull().default(false),
  opens: text('opens'),
  closes: text('closes'),
});

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  number: integer('number').notNull().unique(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  type: orderTypeEnum('type').notNull(),
  address: text('address'),
  notes: text('notes'),
  status: orderStatusEnum('status').notNull().default('RECEIVED'),
  paymentMethod: paymentMethodEnum('payment_method'),
  paymentStatus: paymentStatusEnum('payment_status').notNull().default('PENDING'),
  totalCents: integer('total_cents').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('orders_created_idx').on(t.createdAt)]);

export const orderItems = pgTable('order_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  menuItemId: uuid('menu_item_id').references(() => menuItems.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  qty: integer('qty').notNull(),
  unitPriceCents: integer('unit_price_cents').notNull(),
  notes: text('notes'),
});

export const transactions = pgTable('transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  type: txTypeEnum('type').notNull(),
  description: text('description').notNull(),
  amountCents: integer('amount_cents').notNull(),
  category: text('category'),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
  orderId: uuid('order_id').unique().references(() => orders.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('tx_occurred_idx').on(t.occurredAt)]);

export const stockItems = pgTable('stock_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  unit: text('unit').notNull(),
  quantity: numeric('quantity', { precision: 12, scale: 3, mode: 'number' }).notNull().default(0),
  minQuantity: numeric('min_quantity', { precision: 12, scale: 3, mode: 'number' }).notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const stockMovements = pgTable('stock_movements', {
  id: uuid('id').primaryKey().defaultRandom(),
  stockItemId: uuid('stock_item_id').notNull().references(() => stockItems.id, { onDelete: 'cascade' }),
  type: stockMovementTypeEnum('type').notNull(),
  quantity: numeric('quantity', { precision: 12, scale: 3, mode: 'number' }).notNull(),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const employees = pgTable('employees', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  monthlySalaryCents: integer('monthly_salary_cents').notNull().default(0),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const employeePayments = pgTable('employee_payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  employeeId: uuid('employee_id').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  amountCents: integer('amount_cents').notNull(),
  paidAt: date('paid_at', { mode: 'string' }).notNull(),
  reference: text('reference'),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
