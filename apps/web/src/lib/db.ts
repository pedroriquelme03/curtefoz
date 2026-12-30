import { createDatabaseConnector } from '@aws-amplifygen3/db-js';
import pg from 'pg';

let pool: Promise<pg.Pool> | undefined;

async function connect() {
  // Na AWS a conexão vem do Amplify; DATABASE_URL só existe no desenvolvimento local.
  const local = process.env.DATABASE_URL;
  const created = new pg.Pool(local ? { connectionString: local } : await createDatabaseConnector().pgConfig());
  // Sem isto, uma conexão ociosa que cai (o banco dorme) derruba o processo.
  created.on('error', (error) => console.error('conexão ociosa perdida', error.message));
  return created;
}

export function db() {
  pool ??= connect().catch((error) => {
    pool = undefined;
    throw error;
  });
  return pool;
}
