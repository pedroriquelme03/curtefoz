// Precisa do site, do Postgres local e de test/auth-server.mjs rodando.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import pg from 'pg';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const AUTH = process.env.AMPLIFY_BACKEND_URL ?? 'http://localhost:3200';
const url = process.env.DATABASE_URL;
if (!url || !['localhost', '127.0.0.1'].includes(new URL(url).hostname)) throw new Error('use um banco local');
const db = new pg.Client({ connectionString: url });
const PAGES = ['/admin', '/admin/cliques', '/admin/cadastros/novo', '/admin/cadastros/itaipu'];

before(async () => {
  await db.connect();
  await db.query("insert into public.admins (email) values ('admin@teste.local'), ('naoverificado@teste.local') on conflict do nothing");
});
after(() => db.end());

async function session(email) {
  const response = await fetch(`${AUTH}/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: 'hpk_v1.local', Origin: BASE },
    body: JSON.stringify({ email, password: 'senha-de-teste-123' }),
  });
  assert.equal(response.status, 200);
  return response.headers.getSetCookie()[0].split(';')[0];
}
const status = async (path, cookie) => (await fetch(BASE + path, { redirect: 'manual', headers: cookie ? { cookie } : {} })).status;

test('sem login, nenhuma página do painel abre', async () => {
  for (const page of PAGES) assert.equal(await status(page), 307, page);
  assert.equal(await status('/admin', 'amplifygen3.session_token=inventado'), 307);
});

test('conta fora da lista ou sem e-mail verificado não entra', async () => {
  for (const email of ['intruso@teste.local', 'naoverificado@teste.local']) {
    const cookie = await session(email);
    for (const page of PAGES) assert.equal(await status(page, cookie), 307, `${email} ${page}`);
  }
});

test('administrador entra', async () => {
  const cookie = await session('admin@teste.local');
  for (const page of PAGES) assert.equal(await status(page, cookie), 200, page);
});

test('foto inexistente devolve 404', async () => {
  assert.equal(await status('/img/x'), 404);
  assert.equal(await status('/img/00000000-0000-0000-0000-000000000000'), 404);
});
