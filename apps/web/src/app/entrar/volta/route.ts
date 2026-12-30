import type { NextRequest } from 'next/server';

import { authCall, cookie, createLoginCode, sessionPair, setCookie } from '@/lib/account';
import { appReturn, backTo, RETURNS, type Flow } from '@/lib/login-return';

export const dynamic = 'force-dynamic';

const YEAR = 365 * 24 * 60 * 60; // quem decide se a sessão vale é o servidor de login

/** O Amplify devolve a pessoa em "/?amplifygen3_mode=token&…"; o next.config traz para cá. */
export async function GET(request: NextRequest) {
  const clear = setCookie(request, 'conta_fluxo', '', 0);
  let flow: Flow & { jar: string };
  try {
    const saved = JSON.parse(cookie(request, 'conta_fluxo') ?? '');
    flow = {
      app: appReturn(saved.app ?? null), challenge: String(saved.challenge), jar: String(saved.jar),
      page: RETURNS.find((r) => r === saved.page) ?? '/perfil',
    };
  } catch {
    // Link aberto fora do navegador que começou o login.
    return backTo({ page: '/perfil', challenge: '' }, { erro: 'login' }, [clear]);
  }

  const handle = request.nextUrl.searchParams.get('amplifygen3_resume');
  // Sem o código, a pessoa cancelou na tela do Google ou da Apple.
  if (!handle) return backTo(flow, { erro: 'cancelado' }, [clear]);
  try {
    const { response, pairs } = await authCall(request, 'POST', '/token-mode/resume', flow.jar, { handle });
    const { redirectTo } = response.ok ? await response.json() : { redirectTo: undefined };
    const failure = redirectTo && new URL(redirectTo).searchParams.get('error');
    const session = sessionPair(pairs);
    if (failure || !session) {
      const reason = failure === 'account_not_linked' ? 'outra-conta' : failure === 'access_denied' ? 'cancelado' : 'login';
      if (reason === 'login') console.error('login não concluído', response.status, failure);
      return backTo(flow, { erro: reason }, [clear]);
    }
    if (flow.app) return backTo(flow, { codigo: await createLoginCode(session, flow.challenge) }, [clear]);
    return backTo(flow, {}, [clear, setCookie(request, 'conta', session, YEAR)]);
  } catch (error) {
    console.error('login não concluído', error);
    return backTo(flow, { erro: 'login' }, [clear]);
  }
}
