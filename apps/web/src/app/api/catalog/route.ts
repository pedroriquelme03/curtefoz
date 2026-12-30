import { db } from '@/lib/db';
import { contactFor } from '@/lib/outbound';

export const dynamic = 'force-dynamic';

const CATEGORIES = `
  select id, label, title, icon, is_person as person
  from public.categories order by position, id`;

// O app recebe só o tipo de contato. O telefone sai apenas pelo link rastreado.
const LISTINGS = `
  select id, category_id as category, name, summary, about, tags, facts, location,
         image_url as image, rating::float8 as rating, is_sample as sample,
         website_url, whatsapp
  from public.listings where is_published order by position, id`;

export async function GET() {
  const headers = { 'Access-Control-Allow-Origin': '*' };
  try {
    const pool = await db();
    const [categories, listings] = await Promise.all([pool.query(CATEGORIES), pool.query(LISTINGS)]);
    const items = listings.rows.map(({ website_url, whatsapp, ...item }) => ({ ...item, contact: contactFor(website_url, whatsapp) }));
    return Response.json(
      { categories: categories.rows, items },
      { headers: { ...headers, 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=86400' } },
    );
  } catch (error) {
    console.error('falha ao ler o catálogo', error);
    return Response.json({ error: 'Catálogo indisponível' }, { status: 503, headers: { ...headers, 'Cache-Control': 'no-store' } });
  }
}
