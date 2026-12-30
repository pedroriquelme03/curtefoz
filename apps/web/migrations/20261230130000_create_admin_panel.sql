-- Quem pode entrar no painel. Ter login não basta: o e-mail precisa estar aqui.
create table public.admins (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

create table public.listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id text not null references public.listings (id) on delete cascade,
  data bytea not null check (octet_length(data) <= 2097152),
  created_at timestamptz not null default now()
);
create index listing_photos_listing_idx on public.listing_photos (listing_id);

alter table public.listings add column updated_by text;
create index link_clicks_created_idx on public.link_clicks (created_at);

alter table public.admins enable row level security;
alter table public.listing_photos enable row level security;
