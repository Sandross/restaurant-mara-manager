import 'dotenv/config';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createDb, createPool } from './db';

async function main() {
  const pool = createPool();
  await migrate(createDb(pool), { migrationsFolder: './drizzle' });
  await pool.end();
  console.log('migrations applied');
}
main().catch((e) => { console.error(e); process.exit(1); });
