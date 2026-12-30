import 'server-only';

import { createServerAdmin } from '@aws-amplifygen3/auth-js/server';
import { createHash, randomBytes, sign } from 'node:crypto';
import type { NextRequest } from 'next/server';

import { backend, SESSION } from './auth';
import { db } from './db';

// Conta do turista: entra com Google ou Apple, serve só para guardar favoritos.
// Usa um cookie próprio, separado do painel: entrar no app nunca abre o painel.

export const PROVIDERS = ['google', 'apple'] as const;
export type Provider = (typeof PROVIDERS)[number];

/** Só aparecem no app os logins já configurados no Amplify (variável LOGIN_PROVIDERS=google,apple). */
export const enabledProviders = (): Provider[] => {
  const on = (process.env.LOGIN_PROVIDERS ?? '').split(',').map((p) => p.trim());
  return PROVIDERS.filter((p) => on.includes(p));
};

export function siteOrigin(request: NextRequest) {
  const first = (name: string) => request.headers.get(name)?.split(',')[0].trim();
  const host = first('x-forwarded-host') ?? first('host') ?? request.nextUrl.host;
  const proto = first('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
  return `${proto}://${host}`;
}

const secure = (request: NextRequest) => siteOrigin(request).startsWith('https:');
const cookieName = (request: NextRequest, name: string) => (secure(request) ? `__Host-${name}` : name);

export const cookie = (request: NextRequest, name: 'conta' | 'conta_fluxo') =>
  request.cookies.get(cookieName(request, name))?.value;

export const setCookie = (request: NextRequest, name: 'conta' | 'conta_fluxo', value: string, maxAge: number) =>
  `${cookieName(request, name)}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure(request) ? '; Secure' : ''}`;

/** Chamada ao serviço de login. `jar` são os cookies dele, que viajam em um cabeçalho. */
export async function authCall(request: NextRequest, method: 'GET' | 'POST', path: string, jar: string, body?: object) {
  const { baseUrl, key } = backend();
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      apikey: key, Origin: siteOrigin(request), 'X-AmplifyGen3-Session': jar,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body && JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  let lines: unknown = [];
  try { lines = JSON.parse(response.headers.get('x-amplifygen3-set-session') ?? '[]'); } catch { /* sem cookies */ }
  // "nome=valor" de cada cookie, sem os que vieram vazios (é assim que ele manda apagar).
  const pairs = (Array.isArray(lines) ? lines : []).map((l) => String(l).split(';')[0].trim()).filter((p) => !p.endsWith('='));
  return { response, pairs };
}

export const sessionPair = (pairs: string[]) => pairs.find((p) => SESSION.test(p.slice(0, p.indexOf('='))));

/** A sessão vem do cookie (site) ou do cabeçalho Authorization (apps). */
function sessionOf(request: NextRequest) {
  const bearer = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  const value = bearer ?? cookie(request, 'conta');
  return value && SESSION.test(value.slice(0, value.indexOf('='))) && !/[;\r\n]/.test(value) ? value : undefined;
}

export type Account = { id: string; name: string; email: string; session: string };

export async function currentAccount(request: NextRequest): Promise<Account | null> {
  const session = sessionOf(request);
  if (!session) return null;
  const { response } = await authCall(request, 'GET', '/get-session', session);
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`sessão não conferida: ${response.status}`);
  const user = (await response.json())?.user;
  return user ? { id: user.id, name: user.name ?? '', email: user.email ?? '', session } : null;
}

/** Bloqueia pedidos que outro site tente fazer usando o cookie da pessoa. */
export const fromOurSite = (request: NextRequest) =>
  request.headers.has('authorization') || request.headers.get('origin') === siteOrigin(request);

export const json = (data: object, status = 200, headers: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

export const sha256url = (text: string) => createHash('sha256').update(text).digest('base64url');

export async function createLoginCode(session: string, challenge: string) {
  const code = randomBytes(32).toString('base64url');
  const pool = await db();
  await pool.query('delete from public.login_codes where expires_at < now()');
  await pool.query('insert into public.login_codes (code_hash, challenge, session) values ($1, $2, $3)', [sha256url(code), challenge, session]);
  return code;
}

export async function redeemLoginCode(code: string, verifier: string): Promise<string | null> {
  const { rows } = await (await db()).query(
    'delete from public.login_codes where code_hash = $1 returning challenge, session, expires_at > now() as valid', [sha256url(code)]);
  return rows[0]?.valid && rows[0].challenge === sha256url(verifier) ? rows[0].session : null;
}

/** A Apple exige que o app desfaça o "Iniciar sessão com a Apple" quando a conta é excluída. */
async function revokeApple(request: NextRequest, session: string) {
  const { APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY } = process.env;
  const { response: list } = await authCall(request, 'GET', '/list-accounts', session);
  if (!list.ok) throw new Error(`contas ligadas: ${list.status}`);
  const linked = (await list.json()).find((a: { id: string; providerId: string }) => a.providerId === 'apple');
  if (!linked) return;
  if (!APPLE_CLIENT_ID || !APPLE_TEAM_ID || !APPLE_KEY_ID || !APPLE_PRIVATE_KEY) throw new Error('variáveis APPLE_* não definidas');

  let { response } = await authCall(request, 'POST', '/refresh-token', session, { accountId: linked.id });
  if (!response.ok) ({ response } = await authCall(request, 'POST', '/get-access-token', session, { accountId: linked.id }));
  if (!response.ok) throw new Error(`token da Apple: ${response.status}`);
  const tokens = await response.json();
  const token = tokens.refreshToken ?? tokens.accessToken;
  if (!token) throw new Error('a Apple não devolveu token');

  const now = Math.floor(Date.now() / 1000);
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = `${part({ alg: 'ES256', kid: APPLE_KEY_ID })}.${part({ iss: APPLE_TEAM_ID, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: APPLE_CLIENT_ID })}`;
  const signature = sign('sha256', Buffer.from(unsigned), { key: APPLE_PRIVATE_KEY.replace(/\\n/g, '\n'), dsaEncoding: 'ieee-p1363' });
  const revoked = await fetch(process.env.APPLE_REVOKE_URL ?? 'https://appleid.apple.com/auth/revoke', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: APPLE_CLIENT_ID, client_secret: `${unsigned}.${signature.toString('base64url')}`,
      token, token_type_hint: tokens.refreshToken ? 'refresh_token' : 'access_token',
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!revoked.ok) throw new Error(`a Apple recusou a revogação: ${revoked.status}`);
}

/** Apaga a conta na hora: login, sessões e favoritos. Não dá para desfazer. */
export async function deleteAccount(request: NextRequest, account: Account) {
  // Uma falha na Apple não pode impedir a pessoa de sair; fica no log para revogar à mão.
  await revokeApple(request, account.session).catch((error) => console.error('acesso da Apple não revogado', account.id, error));
  const { error } = await createServerAdmin({ baseUrl: backend().baseUrl }).deleteUser({ userId: account.id });
  if (error) throw error;
}
