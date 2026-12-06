import 'dotenv/config';
import { count } from 'drizzle-orm';
import { createDb, createPool } from './db';
import { menuItems, stockItems } from './schema';

async function main() {
  const pool = createPool();
  const db = createDb(pool);
  const [{ n }] = await db.select({ n: count() }).from(menuItems);
  if (n === 0) {
    await db.insert(menuItems).values([
      { name: 'Marmita Grande', description: 'Arroz, feijão, frango grelhado, salada e farofa', priceCents: 2200, availableToday: true, sortOrder: 1 },
      { name: 'Marmita Média', description: 'Arroz, feijão, bife acebolado e legumes', priceCents: 1800, availableToday: true, sortOrder: 2 },
      { name: 'Marmita Pequena', description: 'Arroz, feijão, carne moída e salada', priceCents: 1500, availableToday: true, sortOrder: 3 },
      { name: 'Feijoada (sábado)', description: 'Feijoada completa com couve, laranja e farofa', priceCents: 2800, availableToday: false, sortOrder: 4 },
      { name: 'Suco natural 500ml', description: 'Laranja ou maracujá', priceCents: 700, availableToday: true, sortOrder: 5 },
      { name: 'Refrigerante lata', description: 'Coca-Cola, Guaraná ou Fanta', priceCents: 600, availableToday: true, sortOrder: 6 },
    ]);
    console.log('menu seeded');
  } else console.log('menu already has items, skipped');
  const [{ s }] = await db.select({ s: count() }).from(stockItems);
  if (s === 0) {
    await db.insert(stockItems).values([
      { name: 'Arroz', unit: 'kg', quantity: 25, minQuantity: 10 },
      { name: 'Feijão', unit: 'kg', quantity: 8, minQuantity: 10 },
      { name: 'Frango', unit: 'kg', quantity: 15, minQuantity: 8 },
    ]);
    console.log('stock seeded');
  }
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
