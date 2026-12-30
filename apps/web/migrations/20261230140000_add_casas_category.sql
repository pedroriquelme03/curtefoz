-- "Casas para alugar" entra logo depois de "Hotéis".
update public.categories set position = position + 1
where position > (select position from public.categories where id = 'hoteis');

insert into public.categories (id, label, title, icon, is_person, position)
select 'casas', 'Casas', 'Casas para alugar', 'home', false, position + 1
from public.categories where id = 'hoteis';
