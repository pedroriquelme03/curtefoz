import type { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { destinationFor, isBot, mapFor, platformFrom } from '@/lib/outbound';

const page = (status: number, text: string) =>
  new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Curte Foz</title><body style="font:18px/1.5 system-ui;padding:2rem;color:#12291F"><p>${text}</p>`, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const pool = await db();
    const { rows } = await pool.query(
      'select id, name, category_id, website_url, whatsapp, location from public.listings where id = $1 and is_published',
      [id],
    );
    const listing = rows[0];
    const wantsMap = request.nextUrl.searchParams.get('d') === 'mapa';
    const destination = listing && (wantsMap ? listing.location && mapFor(listing.location) : destinationFor(listing));
    if (!destination) return page(404, 'Este contato não está mais disponível.');

    if (request.method === 'GET' && !isBot(request.headers.get('user-agent'))) {
      // Perder uma contagem é melhor do que barrar o turista.
      await pool
        .query('insert into public.link_clicks (listing_id, channel, platform) values ($1, $2, $3)', [
          id, destination.channel, platformFrom(request.nextUrl.searchParams.get('p')),
        ])
        .catch((error) => console.error('clique não registrado', id, error));
    }

    return new Response(null, {
      status: 302,
      headers: { Location: destination.url, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
    });
  } catch (error) {
    console.error('falha no link rastreado', id, error);
    return page(503, 'Não foi possível abrir agora. Tente de novo em alguns segundos.');
  }
}
