// Aplica migrations/ e seed.sql em um Postgres local. Na AWS quem faz isso é o deploy.
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url || !['localhost', '127.0.0.1'].includes(new URL(url).hostname)) {
  console.error('Defina DATABASE_URL apontando para um Postgres local (localhost).');
  process.exit(1);
}

const db = new pg.Client({ connectionString: url });
await db.connect();
try {
  await db.query('create table if not exists public.local_migrations (name text primary key)');
  const { rows } = await db.query('select name from public.local_migrations');
  const applied = new Set(rows.map((r) => r.name));
  for (const name of (await readdir('migrations')).filter((f) => f.endsWith('.sql')).sort()) {
    if (applied.has(name)) continue;
    await db.query('begin');
    await db.query(await readFile(`migrations/${name}`, 'utf8'));
    await db.query('insert into public.local_migrations values ($1)', [name]);
    await db.query('commit');
    console.log('aplicada:', name);
  }
  await db.query(await readFile('seed.sql', 'utf8'));
  console.log('seed.sql aplicado');
} finally {
  await db.end();
}
