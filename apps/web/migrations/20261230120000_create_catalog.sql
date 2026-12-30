-- RLS ligada e nenhum grant: a Data API pública do Amplify não enxerga estas tabelas.
-- Só o servidor Next.js, que conecta como dono das tabelas, lê e escreve.

create table public.categories (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  label text not null,
  title text not null,
  icon text not null,
  is_person boolean not null default false,
  position integer not null default 0
);

create table public.listings (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  category_id text not null references public.categories (id),
  name text not null,
  summary text not null,
  about text not null,
  tags text[] not null default '{}',
  facts jsonb not null default '[]' check (jsonb_typeof(facts) = 'array'),
  website_url text check (website_url ~ '^https://'),
  whatsapp text check (whatsapp ~ '^[0-9]{10,15}$'),
  image_url text check (image_url ~ '^(https://|/)'),
  rating numeric(2, 1) check (rating between 0 and 5),
  is_sample boolean not null default false,
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_category_idx on public.listings (category_id, position);

-- Sem IP, aparelho ou qualquer dado que identifique o turista (LGPD).
create table public.link_clicks (
  id bigint generated always as identity primary key,
  listing_id text not null references public.listings (id),
  channel text not null check (channel in ('site', 'whatsapp')),
  platform text not null check (platform in ('ios', 'android', 'web', 'outro')),
  created_at timestamptz not null default now()
);
create index link_clicks_listing_idx on public.link_clicks (listing_id, created_at);

alter table public.categories enable row level security;
alter table public.listings enable row level security;
alter table public.link_clicks enable row level security;

insert into public.categories (id, label, title, icon, is_person, position) values
  ('atrativos', 'Atrativos', 'Atrativos e parques', 'camera', false, 1),
  ('restaurantes', 'Restaurantes', 'Restaurantes', 'silverware-fork-knife', false, 2),
  ('hoteis', 'Hotéis', 'Hotéis e resorts', 'bed', false, 3),
  ('motoristas', 'Motoristas', 'Motoristas privados', 'steering', true, 4),
  ('guias', 'Guias', 'Guias de turismo', 'map-marker-account', true, 5),
  ('taxi', 'Táxi', 'Táxi', 'taxi', true, 6),
  ('lojas', 'Lojas', 'Lojas e compras', 'shopping', false, 7);
