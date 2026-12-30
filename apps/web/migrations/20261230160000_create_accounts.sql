-- Favoritos de quem entrou com uma conta. Excluir a conta apaga tudo junto.
create table public.user_favorites (
  user_id text not null references auth."user" (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index user_favorites_listing_idx on public.user_favorites (listing_id);

-- Código de uso único que leva o login do navegador para o app. Vale 2 minutos.
create table public.login_codes (
  code_hash text primary key,
  challenge text not null,
  session text not null,
  expires_at timestamptz not null default now() + interval '2 minutes'
);

alter table public.user_favorites enable row level security;
alter table public.login_codes enable row level security;
