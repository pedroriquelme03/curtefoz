import Link from 'next/link';

import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';

type Row = {
  id: string; name: string; category: string; image_url: string | null; is_published: boolean; is_sample: boolean;
  has_contact: boolean; clicks: number;
};

export default async function Listings({ searchParams }: { searchParams: Promise<{ q?: string | string[]; categoria?: string | string[]; excluido?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const q = String(params.q ?? '').trim();
  const category = String(params.categoria ?? '');
  const pool = await db();
  const [categories, listings] = await Promise.all([
    pool.query<{ id: string; label: string }>('select id, label from public.categories order by position'),
    pool.query<Row>(
      `select l.id, l.name, c.label as category, l.image_url, l.is_published, l.is_sample,
              (l.website_url is not null or l.whatsapp is not null or l.location is not null) as has_contact,
              (select count(*)::int from public.link_clicks k where k.listing_id = l.id and k.created_at > now() - interval '30 days') as clicks
       from public.listings l join public.categories c on c.id = l.category_id
       where ($1 = '' or position(lower($1) in lower(l.name)) > 0) and ($2 = '' or l.category_id = $2)
       order by c.position, l.position, l.name`,
      [q, category],
    ),
  ]);

  return (
    <main className="wrap">
      <div className="head">
        <h1>Cadastros</h1>
        <Link className="btn" href="/admin/cadastros/novo">Novo cadastro</Link>
      </div>
      {params.excluido && <p className="note" role="status">Cadastro excluído.</p>}
      <form className="filters">
        <input name="q" type="search" defaultValue={q} placeholder="Buscar pelo nome" aria-label="Buscar pelo nome" />
        <select name="categoria" defaultValue={category} aria-label="Categoria">
          <option value="">Todas as categorias</option>
          {categories.rows.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <button className="btn quiet">Filtrar</button>
      </form>
      {listings.rows.length === 0 ? (
        <p>{q || category ? 'Nenhum cadastro com esse filtro.' : 'Nenhum cadastro ainda. Comece pelo botão “Novo cadastro”.'}</p>
      ) : (
        <div className="table">
          <table>
            <thead><tr><th>Nome</th><th>Categoria</th><th>Situação</th><th className="num">Cliques em 30 dias</th></tr></thead>
            <tbody>
              {listings.rows.map((l) => (
                <tr key={l.id}>
                  <td>
                    <div className="place">
                      {l.image_url ? <img src={l.image_url} alt="" loading="lazy" /> : <span className="ph" />}
                      <Link href={`/admin/cadastros/${l.id}`}>{l.name}</Link>
                    </div>
                  </td>
                  <td>{l.category}</td>
                  <td>
                    <div className="tags">
                      {l.is_published ? <span className="tag">No app</span> : <span className="tag off">Oculto</span>}
                      {l.is_sample && <span className="tag warn">Exemplo</span>}
                      {!l.has_contact && <span className="tag warn">Sem contato</span>}
                    </div>
                  </td>
                  <td className="num">{l.clicks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
