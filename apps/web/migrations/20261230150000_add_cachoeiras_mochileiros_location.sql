-- "Cachoeiras" depois de "Atrativos"; "Mochileiros" depois de "Casas".
update public.categories set position = position + 1
where position > (select position from public.categories where id = 'atrativos');
insert into public.categories (id, label, title, icon, is_person, position)
select 'cachoeiras', 'Cachoeiras', 'Cachoeiras', 'waterfall', false, position + 1
from public.categories where id = 'atrativos';

update public.categories set position = position + 1
where position > (select position from public.categories where id = 'casas');
insert into public.categories (id, label, title, icon, is_person, position)
select 'mochileiros', 'Mochileiros', 'Mochileiros e motorhome', 'caravan', false, position + 1
from public.categories where id = 'casas';

-- Endereço ou coordenadas ("-25.5, -54.5"), para o botão "Como chegar".
alter table public.listings add column location text check (length(location) between 1 and 200);

alter table public.link_clicks drop constraint link_clicks_channel_check;
alter table public.link_clicks add constraint link_clicks_channel_check check (channel in ('site', 'whatsapp', 'mapa'));
