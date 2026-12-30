import type { NextRequest } from 'next/server';

import { currentAccount, deleteAccount, enabledProviders, fromOurSite, json, setCookie } from '@/lib/account';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const account = await currentAccount(request);
    return json({ user: account && { name: account.name, email: account.email }, providers: enabledProviders() });
  } catch (error) {
    console.error('conta indisponível', error);
    return json({ error: 'indisponível' }, 503);
  }
}

/** Exclui a conta de quem está logado. */
export async function DELETE(request: NextRequest) {
  if (!fromOurSite(request)) return json({ error: 'origem recusada' }, 403);
  try {
    const account = await currentAccount(request);
    if (!account) return json({ error: 'entre de novo' }, 401);
    await deleteAccount(request, account);
    return json({ ok: true }, 200, { 'Set-Cookie': setCookie(request, 'conta', '', 0) });
  } catch (error) {
    console.error('conta não excluída', error);
    return json({ error: 'indisponível' }, 503);
  }
}
