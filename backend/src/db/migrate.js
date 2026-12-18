require('dotenv').config();

const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

async function migrate() {
  const directory = path.resolve(__dirname, '../../../database/migrations');
  const files = fs.readdirSync(directory)
    .filter((name) => /^\d+_[\w-]+\.sql$/.test(name))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

  await pool.query(`CREATE TABLE IF NOT EXISTS public.schema_migrations (
    name text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);

  for (const name of files) {
    const alreadyApplied = await pool.query(
      'SELECT 1 FROM public.schema_migrations WHERE name = $1', [name]
    );
    if (alreadyApplied.rowCount) {
      console.log(`Skipped ${name} (already applied)`);
      continue;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(fs.readFileSync(path.join(directory, name), 'utf8'));
      await client.query('INSERT INTO public.schema_migrations(name) VALUES ($1)', [name]);
      await client.query('COMMIT');
      console.log(`Applied ${name}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw new Error(`Migration ${name} failed: ${error.message}`, { cause: error });
    } finally {
      await client.query('RESET ALL').catch(() => {});
      client.release();
    }
  }
}

migrate()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
