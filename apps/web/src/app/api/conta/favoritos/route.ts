import type { NextRequest } from 'next/server';

import { currentAccount, fromOurSite, json } from '@/lib/account';
import { db } from '@/lib/db';

const ids = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length <= 500 && value.every((v) => typeof v === 'string' && v.length <= 100);

/** Aplica o que mudou no aparelho e devolve a lista completa da conta. */
export async function POST(request: NextRequest) {
  if (!fromOurSite(request)) return json({ error: 'origem recusada' }, 403);
  const body = await request.json().catch(() => null);
  if (!ids(body?.adicionar) || !ids(body?.remover)) return json({ error: 'pedido inválido' }, 400);
  try {
    const account = await currentAccount(request);
    if (!account) return json({ error: 'entre de novo' }, 401);
    const pool = await db();
    if (body.remover.length) await pool.query('delete from public.user_favorites where user_id = $1 and listing_id = any($2)', [account.id, body.remover]);
    if (body.adicionar.length) {
      await pool.query(
        `insert into public.user_favorites (user_id, listing_id)
         select $1, id from public.listings where id = any($2) on conflict do nothing`, [account.id, body.adicionar]);
    }
    const { rows } = await pool.query('select listing_id from public.user_favorites where user_id = $1 order by created_at, listing_id', [account.id]);
    return json({ favoritos: rows.map((r) => r.listing_id) });
  } catch (error) {
    console.error('favoritos não salvos', error);
    return json({ error: 'indisponível' }, 503);
  }
}
