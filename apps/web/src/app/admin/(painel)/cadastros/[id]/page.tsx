import { notFound } from 'next/navigation';

import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { DeleteForm, ListingForm, type ListingValues } from '../form';

export default async function EditListing({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ novo?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { novo } = await searchParams;
  const pool = await db();
  const [categories, listing] = await Promise.all([
    pool.query('select id, label from public.categories order by position'),
    pool.query<ListingValues & { updated_by: string | null; updated: string }>(
      `select name, category_id, summary, about, tags, facts, website_url, whatsapp, location, image_url, position, is_sample, is_published, updated_by,
              to_char(updated_at at time zone 'America/Sao_Paulo', 'DD/MM/YYYY "às" HH24:MI') as updated
       from public.listings where id = $1`, [id]),
  ]);
  const row = listing.rows[0];
  if (!row) notFound();
  return (
    <main className="wrap narrow">
      <div>
        <h1>{row.name}</h1>
        <p className="muted">Alterado em {row.updated}{row.updated_by ? ` por ${row.updated_by}` : ''}</p>
      </div>
      {novo && <p className="note" role="status">Cadastro criado.</p>}
      <ListingForm key={id} id={id} listing={row} categories={categories.rows} />
      <DeleteForm id={id} name={row.name} />
    </main>
  );
}
