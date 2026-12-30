import type { NextRequest } from 'next/server';

import { json, redeemLoginCode } from '@/lib/account';

/** O app troca o código de uso único pela sessão, provando que foi ele quem começou o login. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (typeof body?.codigo !== 'string' || typeof body?.verificador !== 'string') return json({ error: 'pedido inválido' }, 400);
  try {
    const session = await redeemLoginCode(body.codigo, body.verificador);
    return session ? json({ sessao: session }) : json({ error: 'código inválido' }, 400);
  } catch (error) {
    console.error('código não trocado', error);
    return json({ error: 'indisponível' }, 503);
  }
}
