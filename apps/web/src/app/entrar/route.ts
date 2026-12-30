import type { NextRequest } from 'next/server';

import { authCall, enabledProviders, setCookie, siteOrigin } from '@/lib/account';
import { appReturn, backTo, RETURNS } from '@/lib/login-return';

export const dynamic = 'force-dynamic';

/**
 * Começa o login. No site: /entrar?provedor=google&voltar=/perfil.
 * Nos apps, aberto no navegador seguro do sistema: + app=<endereço de volta>&desafio=<PKCE S256>.
 */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const provider = enabledProviders().find((p) => p === query.get('provedor'));
  const app = appReturn(query.get('app'));
  const challenge = query.get('desafio') ?? '';
  const page = RETURNS.find((r) => r === query.get('voltar')) ?? '/perfil';
  if (query.has('app') && (!app || !/^[\w-]{43}$/.test(challenge))) return new Response('Pedido inválido', { status: 400 });
  const flow = { app, challenge, page };
  if (!provider) return backTo(flow, { erro: 'login' });

  try {
    const { response, pairs } = await authCall(request, 'POST', '/sign-in/social', '', {
      provider, callbackURL: `${siteOrigin(request)}/?amplifygen3_mode=token`, amplifygen3Resume: true,
    });
    const url = response.ok ? (await response.json()).url : undefined;
    if (!url) throw new Error(`login recusado: ${response.status}`);
    return new Response(null, {
      status: 302,
      headers: {
        Location: url, 'Cache-Control': 'no-store',
        'Set-Cookie': setCookie(request, 'conta_fluxo', JSON.stringify({ ...flow, jar: pairs.join('; ') }), 600),
      },
    });
  } catch (error) {
    console.error('login não iniciado', provider, error);
    return backTo(flow, { erro: 'login' });
  }
}
