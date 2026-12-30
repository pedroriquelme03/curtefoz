import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { ListingForm } from '../form';

export default async function NewListing() {
  await requireAdmin();
  const { rows } = await (await db()).query('select id, label from public.categories order by position');
  return (
    <main className="wrap narrow">
      <h1>Novo cadastro</h1>
      <ListingForm id={null} categories={rows} />
    </main>
  );
}
