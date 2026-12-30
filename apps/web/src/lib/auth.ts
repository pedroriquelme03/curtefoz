import 'server-only';

import { createServerAuth } from '@aws-amplifygen3/auth-js/server';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { db } from './db';

export const SESSION = /^(__Host-|__Secure-)?amplifygen3\.session_token$/;

export function backend() {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('AMPLIFY_BACKEND_URL e AMPLIFY_BACKEND_PUBLISHABLE_KEY não definidas');
  return { baseUrl: `${url.replace(/\/+$/, '')}/auth`, key };
}

/**
 * O serviço de login só aceita pedidos de origens confiáveis, e o endereço do próprio site é uma delas.
 * O Next já conferiu que este Origin é o do site antes de rodar a ação.
 */
async function originHeader(): Promise<Record<string, string>> {
  const origin = (await headers()).get('origin');
  return origin ? { Origin: origin } : {};
}

async function isAdmin(email: string) {
  const { rowCount } = await (await db()).query('select 1 from public.admins where email = $1', [email.toLowerCase()]);
  return rowCount === 1;
}

/** E-mail do administrador logado, ou null. O acesso é conferido no banco a cada requisição. */
export const currentAdmin = cache(async (): Promise<string | null> => {
  const jar = await cookies();
  if (!jar.getAll().some((c) => SESSION.test(c.name) && c.value)) return null;
  const { baseUrl, key } = backend();
  const { data } = await createServerAuth({ baseUrl, publishableKey: key, cookies: jar }).getUser();
  const user = data.user;
  if (!user?.email || !user.emailVerified) return null;
  return (await isAdmin(user.email)) ? user.email.toLowerCase() : null;
});

/** Toda página e toda ação do painel começa por aqui. */
export async function requireAdmin() {
  return (await currentAdmin()) ?? redirect('/admin/login');
}

export type SignInResult = 'ok' | 'invalid' | 'forbidden' | 'busy';

export async function signIn(email: string, password: string): Promise<SignInResult> {
  const { baseUrl, key } = backend();
  const response = await fetch(`${baseUrl}/sign-in/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, ...(await originHeader()) },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  });
  if (response.status === 429) return 'busy';
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    const { code } = await response.json().catch(() => ({ code: undefined }));
    if (['INVALID_EMAIL_OR_PASSWORD', 'INVALID_EMAIL', 'EMAIL_NOT_VERIFIED'].includes(code)) return 'invalid';
    throw new Error(`login recusado: ${response.status} ${code}`);
  }
  if (!response.ok) throw new Error(`login indisponível: ${response.status}`);

  const { user } = await response.json();
  if (!user?.emailVerified || !(await isAdmin(user.email))) return 'forbidden';

  for (const header of response.headers.getSetCookie()) {
    const [pair, ...attributes] = header.split(';').map((part) => part.trim());
    const name = pair.slice(0, pair.indexOf('='));
    const value = pair.slice(pair.indexOf('=') + 1);
    // O Amplify também manda cópias vazias, para limpar cookies antigos.
    if (!SESSION.test(name) || !value) continue;
    const maxAge = Number(attributes.find((a) => /^max-age=/i.test(a))?.slice(8));
    (await cookies()).set(name, decodeURIComponent(value), {
      httpOnly: true, sameSite: 'lax', path: '/', secure: name.startsWith('__'),
      ...(maxAge > 0 ? { maxAge } : {}),
    });
    return 'ok';
  }
  throw new Error('login sem cookie de sessão');
}

export async function signOut() {
  const jar = await cookies();
  const session = jar.getAll().find((c) => SESSION.test(c.name) && c.value);
  if (!session) return;
  jar.set(session.name, '', { httpOnly: true, sameSite: 'lax', path: '/', secure: session.name.startsWith('__'), maxAge: 0 });

  const { baseUrl, key } = backend();
  // Encerra a sessão também no servidor; se falhar, o cookie já saiu deste navegador.
  await fetch(`${baseUrl}/sign-out`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', apikey: key, ...(await originHeader()),
      Cookie: `${session.name}=${encodeURIComponent(session.value)}`,
    },
    body: '{}',
  }).then((r) => { if (!r.ok) console.error('sessão não encerrada no servidor', r.status); })
    .catch((error) => console.error('sessão não encerrada no servidor', error));
}
