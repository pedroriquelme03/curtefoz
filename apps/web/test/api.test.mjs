// Testa a API de verdade, com Postgres. Precisa de BASE_URL e DATABASE_URL (local).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import pg from 'pg';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const phone = { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' };
const open = (path, headers = phone, method = 'GET') => fetch(base + path, { redirect: 'manual', headers, method });
const clicks = async (id) =>
  (await db.query('select channel, platform from public.link_clicks where listing_id = $1 order by id', [id])).rows;

const clean = async () => {
  await db.query("delete from public.link_clicks where listing_id like 'teste-%'");
  await db.query("delete from public.listings where id like 'teste-%'");
};

before(async () => {
  assert.ok(['localhost', '127.0.0.1'].includes(new URL(process.env.DATABASE_URL).hostname), 'use um banco local');
  await db.connect();
  await clean();
  const add = (id, site, whatsapp, published) =>
    db.query(
      `insert into public.listings (id, category_id, name, summary, about, website_url, whatsapp, is_published)
       values ($1, 'motoristas', 'Zé & Cia', 's', 'a', $2, $3, $4)`, [id, site, whatsapp, published]);
  await add('teste-site', 'https://example.com/a?x=1', null, true);
  await add('teste-airbnb', 'https://www.airbnb.com.br/rooms/123', null, true);
  await add('teste-zap', null, '5545999990000', true);
  await add('teste-oculto', 'https://example.com/', null, false);
  await add('teste-sem-contato', null, null, true);
});
after(async () => { await clean(); await db.end(); });

test('catálogo traz categorias e cadastros publicados, sem telefone', async () => {
  const res = await fetch(`${base}/api/catalog`);
  assert.equal(res.status, 200);
  const text = await res.text();
  const { categories, items } = JSON.parse(text);
  assert.equal(categories.length, 10);
  assert.deepEqual(categories.map((c) => c.id), ['atrativos', 'cachoeiras', 'restaurantes', 'hoteis', 'casas', 'mochileiros', 'motoristas', 'guias', 'taxi', 'lojas']);
  assert.equal(items.find((i) => i.id === 'teste-site').contact, 'site');
  assert.equal(items.find((i) => i.id === 'teste-airbnb').contact, 'airbnb');
  assert.ok(!text.includes('airbnb.com') && !text.includes('website_url'));
  assert.ok(items.some((i) => i.id === 'cataratas-do-iguacu'));
  assert.equal(items.find((i) => i.id === 'teste-zap').contact, 'whatsapp');
  assert.ok(!items.some((i) => i.id === 'teste-oculto'));
  assert.ok(!text.includes('5545999990000'));
});

test('site: conta o clique e redireciona com UTM, mantendo os parâmetros', async () => {
  const res = await open('/r/teste-site?p=ios');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'),
    'https://example.com/a?x=1&utm_source=curtefoz&utm_medium=app&utm_campaign=motoristas&utm_content=teste-site');
  assert.match(res.headers.get('cache-control'), /no-store/);
  assert.deepEqual(await clicks('teste-site'), [{ channel: 'site', platform: 'ios' }]);
});

test('airbnb: abre o anúncio e conta o clique', async () => {
  const res = await open('/r/teste-airbnb?p=ios');
  assert.equal(res.status, 302);
  const url = new URL(res.headers.get('location'));
  assert.equal(url.origin + url.pathname, 'https://www.airbnb.com.br/rooms/123');
  assert.equal((await clicks('teste-airbnb')).length, 1);
});

test('whatsapp: abre a conversa com mensagem pronta; plataforma estranha vira "outro"', async () => {
  const res = await open('/r/teste-zap?p=xpto');
  const url = new URL(res.headers.get('location'));
  assert.equal(url.origin + url.pathname, 'https://wa.me/5545999990000');
  assert.equal(url.searchParams.get('text'), 'Olá, Zé & Cia! Encontrei você no Curte Foz.');
  assert.deepEqual(await clicks('teste-zap'), [{ channel: 'whatsapp', platform: 'outro' }]);
});

test('mapa: abre a rota e conta em separado; sem localização dá 404', async () => {
  await db.query("update public.listings set location = 'Rua A & B, 10' where id = 'teste-zap'");
  const before = (await clicks('teste-zap')).length;
  const url = new URL((await open('/r/teste-zap?d=mapa&p=ios')).headers.get('location'));
  assert.equal(url.hostname, 'www.google.com');
  assert.equal(url.searchParams.get('destination'), 'Rua A & B, 10');
  assert.deepEqual((await clicks('teste-zap')).slice(before), [{ channel: 'mapa', platform: 'ios' }]);
  assert.equal((await open('/r/teste-site?d=mapa')).status, 404);
});

test('robô e HEAD redirecionam sem contar', async () => {
  const before = (await clicks('teste-site')).length;
  assert.equal((await open('/r/teste-site', { 'user-agent': 'WhatsApp/2.23' })).status, 302);
  assert.equal((await open('/r/teste-site', phone, 'HEAD')).status, 302);
  assert.equal((await clicks('teste-site')).length, before);
});

test('oculto, sem contato, inexistente e tentativa de injeção dão 404', async () => {
  for (const id of ['teste-oculto', 'teste-sem-contato', 'nao-existe', encodeURIComponent("' or 1=1 --")])
    assert.equal((await open(`/r/${id}`)).status, 404, id);
});
