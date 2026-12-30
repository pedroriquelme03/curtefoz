import type { NextRequest } from 'next/server';

import { authCall, currentAccount, fromOurSite, json, setCookie } from '@/lib/account';

export async function POST(request: NextRequest) {
  if (!fromOurSite(request)) return json({ error: 'origem recusada' }, 403);
  try {
    const account = await currentAccount(request);
    if (account) {
      const { response } = await authCall(request, 'POST', '/sign-out', account.session, {});
      if (!response.ok) console.error('sessão não encerrada no servidor', response.status);
    }
  } catch (error) {
    console.error('sessão não encerrada no servidor', error);
  }
  return json({ ok: true }, 200, { 'Set-Cookie': setCookie(request, 'conta', '', 0) });
}
