// Cria o banco de testes (mara_test) se não existir e aplica as migrations.
const { Pool } = require('pg');
const { drizzle } = require('drizzle-orm/node-postgres');
const { migrate } = require('drizzle-orm/node-postgres/migrator');

module.exports = async () => {
  const admin = new Pool({ connectionString: process.env.TEST_ADMIN_URL ?? 'postgres://mara:mara@localhost:5432/mara' });
  const { rowCount } = await admin.query("select 1 from pg_database where datname = 'mara_test'");
  if (!rowCount) await admin.query('create database mara_test');
  await admin.end();
  const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL ?? 'postgres://mara:mara@localhost:5432/mara_test' });
  await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
  await pool.end();
};
