import Link from 'next/link';

import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';

const PERIODS = [7, 30, 90];
type Row = { id: string; name: string; category: string; site: number; whatsapp: number; mapa: number; total: number };

export default async function Clicks({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  await requireAdmin();
  const asked = Number((await searchParams).dias);
  const days = PERIODS.includes(asked) ? asked : 30;
  // Dias inteiros no horário de Foz, contando hoje.
  const { rows } = await (await db()).query<Row>(
    `select l.id, l.name, c.label as category,
            count(*) filter (where k.channel = 'site')::int as site,
            count(*) filter (where k.channel = 'whatsapp')::int as whatsapp,
            count(*) filter (where k.channel = 'mapa')::int as mapa, count(*)::int as total
     from public.link_clicks k
     join public.listings l on l.id = k.listing_id join public.categories c on c.id = l.category_id
     where k.created_at >= (date_trunc('day', now() at time zone 'America/Sao_Paulo') - make_interval(days => $1 - 1)) at time zone 'America/Sao_Paulo'
     group by l.id, l.name, c.label order by total desc, l.name`, [days]);
  const sum = (key: 'site' | 'whatsapp' | 'mapa' | 'total') => rows.reduce((n, r) => n + r[key], 0);

  return (
    <main className="wrap">
      <div className="head">
        <h1>Cliques</h1>
        <div className="tags">
          {PERIODS.map((p) => <Link key={p} className={p === days ? 'btn' : 'btn quiet'} aria-current={p === days ? 'page' : undefined} href={`/admin/cliques?dias=${p}`}>{p} dias</Link>)}
        </div>
      </div>
      {rows.length === 0 ? <p>Nenhum clique nos últimos {days} dias.</p> : (
        <>
          <div className="totals">
            <p><b>{sum('total')}</b>cliques no total</p>
            <p><b>{sum('site')}</b>para sites</p>
            <p><b>{sum('whatsapp')}</b>para o WhatsApp</p>
            <p><b>{sum('mapa')}</b>para o mapa</p>
          </div>
          <div className="table">
            <table>
              <thead><tr><th>Parceiro</th><th>Categoria</th><th className="num">Site</th><th className="num">WhatsApp</th><th className="num">Mapa</th><th className="num">Total</th><th><span className="muted">Comparação</span></th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/admin/cadastros/${r.id}`}>{r.name}</Link></td><td>{r.category}</td>
                    <td className="num">{r.site}</td><td className="num">{r.whatsapp}</td><td className="num">{r.mapa}</td><td className="num"><strong>{r.total}</strong></td>
                    <td aria-hidden><span className="meter"><i style={{ width: `${(100 * r.total) / rows[0].total}%` }} /></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <p className="hint">Conta toques nos botões de contato e “Como chegar” do app. Não mostra se a pessoa comprou ou reservou.</p>
    </main>
  );
}
