// Conta do turista: login, favoritos e exclusão. Precisa do site e do test/auth-server.mjs rodando,
// com LOGIN_PROVIDERS=google,apple, ALLOW_EXPO_GO vazio e as variáveis APPLE_* de teste (ver README).
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import pg from 'pg';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const auth = process.env.AMPLIFY_BACKEND_URL;
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const EMAIL = 'turista@teste.local';
const clean = () => db.query('delete from auth."user" where email = $1', [EMAIL]);
const users = async () => (await db.query('select id from auth."user" where email = $1', [EMAIL])).rowCount;

before(async () => {
  assert.ok(['localhost', '127.0.0.1'].includes(new URL(process.env.DATABASE_URL).hostname), 'use um banco local');
  await db.connect();
});
beforeEach(clean);
after(async () => { await clean(); await db.end(); });

const go = (url, headers = {}) => fetch(url, { redirect: 'manual', headers });
const cookieOf = (response, name) => response.headers.getSetCookie().find((c) => c.startsWith(`${name}=`))?.split(';')[0];

async function login(query, email = EMAIL) {
  const start = await go(`${base}/entrar?${query}`);
  assert.equal(start.status, 302);
  const flow = cookieOf(start, 'conta_fluxo');
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const provider = await go(`${auth}/falso/volta?state=${state}&email=${email}`);
  return { flow, back: provider.headers.get('location') };
}
async function webLogin(provider = 'google') {
  const { flow, back } = await login(`provedor=${provider}`);
  const done = await go(back, { cookie: flow });
  assert.equal(done.headers.get('location'), '/perfil');
  return cookieOf(done, 'conta');
}
const post = (path, body, headers) =>
  fetch(base + path, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...headers } });

test('sem login: conta vazia, favoritos e exclusão recusados', async () => {
  assert.deepEqual(await (await go(`${base}/api/conta`)).json(), { user: null, providers: ['google', 'apple'] });
  assert.equal((await post('/api/conta/favoritos', { adicionar: [], remover: [] }, { origin: base })).status, 401);
  assert.equal((await fetch(`${base}/api/conta`, { method: 'DELETE', headers: { origin: base } })).status, 401);
});

test('site: entra, guarda favoritos, e a conta não abre o painel', async () => {
  const cookie = await webLogin();
  const me = await (await go(`${base}/api/conta`, { cookie })).json();
  assert.equal(me.user.email, EMAIL);
  const h = { cookie, origin: base };
  const save = async (adicionar, remover = []) => (await (await post('/api/conta/favoritos', { adicionar, remover }, h)).json()).favoritos;
  assert.deepEqual(await save(['itaipu', 'nao-existe']), ['itaipu']);
  assert.deepEqual((await save(['cataratas-do-iguacu'])).sort(), ['cataratas-do-iguacu', 'itaipu']);
  assert.deepEqual(await save([], ['itaipu']), ['cataratas-do-iguacu']);
  const token = cookie.slice(cookie.indexOf('=') + 1);
  assert.match((await go(`${base}/admin`, { cookie: `${cookie}; ${decodeURIComponent(token)}` })).headers.get('location') ?? '', /admin\/login/);
});

test('outro site não consegue mexer na conta', async () => {
  const cookie = await webLogin();
  for (const origin of ['https://malicioso.example', undefined]) {
    const headers = { cookie, ...(origin ? { origin } : {}) };
    assert.equal((await fetch(`${base}/api/conta`, { method: 'DELETE', headers })).status, 403);
    assert.equal((await post('/api/conta/favoritos', { adicionar: ['itaipu'], remover: [] }, headers)).status, 403);
  }
  assert.equal(await users(), 1);
});

test('sair encerra a sessão no servidor', async () => {
  const cookie = await webLogin();
  assert.equal((await post('/api/conta/sair', {}, { cookie, origin: base })).status, 200);
  assert.equal((await (await go(`${base}/api/conta`, { cookie })).json()).user, null);
  assert.equal(await users(), 1);
});

test('excluir apaga usuário, sessões e favoritos, e desfaz o acesso da Apple', async () => {
  const cookie = await webLogin('apple');
  await post('/api/conta/favoritos', { adicionar: ['itaipu'], remover: [] }, { cookie, origin: base });
  const before = (await (await go(`${auth}/falso/revogados`)).json()).length;
  const done = await fetch(`${base}/api/conta`, { method: 'DELETE', headers: { cookie, origin: base } });
  assert.equal(done.status, 200);
  assert.equal(await users(), 0);
  const { rows } = await db.query('select count(*)::int as n from public.user_favorites f where not exists (select 1 from auth."user" u where u.id = f.user_id)');
  assert.equal(rows[0].n, 0);
  assert.equal((await (await go(`${base}/api/conta`, { cookie })).json()).user, null);
  const revoked = await (await go(`${auth}/falso/revogados`)).json();
  assert.equal(revoked.length, before + 1);
  assert.equal(revoked.at(-1).token, 'rt-apple');
  assert.equal(revoked.at(-1).client_secret.split('.').length, 3);
});

test('app: recebe código de uso único e só ele consegue trocar', async () => {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const native = async () => {
    const { flow, back } = await login(new URLSearchParams({ provedor: 'google', app: 'curtefoz://entrar', desafio: challenge }));
    const to = new URL((await go(back, { cookie: flow })).headers.get('location'));
    assert.equal(to.protocol, 'curtefoz:');
    return to.searchParams.get('codigo');
  };
  assert.equal((await post('/api/conta/trocar', { codigo: await native(), verificador: 'errado' })).status, 400);
  const codigo = await native();
  const { sessao } = await (await post('/api/conta/trocar', { codigo, verificador: verifier })).json();
  assert.equal((await post('/api/conta/trocar', { codigo, verificador: verifier })).status, 400);
  const headers = { authorization: `Bearer ${sessao}` };
  assert.equal((await (await go(`${base}/api/conta`, headers)).json()).user.email, EMAIL);
  assert.equal((await fetch(`${base}/api/conta`, { method: 'DELETE', headers })).status, 200);
  assert.equal(await users(), 0);
});

test('login não vai para endereço de fora, nem termina em outro navegador', async () => {
  for (const app of ['https://malicioso.example', 'exp://1.2.3.4:8081/--/entrar', 'curtefoz://entrar.malicioso']) {
    assert.equal((await go(`${base}/entrar?provedor=google&desafio=${'a'.repeat(43)}&app=${encodeURIComponent(app)}`)).status, 400);
  }
  const start = await go(`${base}/entrar?provedor=google&voltar=https://malicioso.example`);
  assert.equal(JSON.parse(decodeURIComponent(cookieOf(start, 'conta_fluxo').split('=')[1])).page, '/perfil');
  const { back } = await login('provedor=google');
  const other = await go(back);
  assert.equal(other.headers.get('location'), '/perfil?erro=login');
  assert.equal(cookieOf(other, 'conta'), undefined);
});

test('cancelar e e-mail que já é do painel voltam com aviso', async () => {
  const { flow } = await login('provedor=google');
  assert.equal((await go(`${base}/?amplifygen3_mode=token&error=access_denied`, { cookie: flow })).headers.get('location'), '/perfil?erro=cancelado');
  const admin = await login('provedor=google', 'admin@teste.local');
  assert.equal((await go(admin.back, { cookie: admin.flow })).headers.get('location'), '/perfil?erro=outra-conta');
});

test('páginas públicas exigidas pelas lojas abrem sem login', async () => {
  for (const [path, text] of [['/privacidade', 'Política de Privacidade'], ['/termos', 'Termos de uso'], ['/ajuda', 'Ajuda'], ['/excluir-conta', 'Excluir sua conta do Curte Foz']]) {
    const page = await go(base + path);
    assert.equal(page.status, 200);
    assert.ok((await page.text()).includes(text));
  }
});
