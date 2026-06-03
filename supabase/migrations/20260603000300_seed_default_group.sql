insert into public.groups (id, name)
values (
  '00000000-0000-4000-8000-000000000001',
  'Accountability Group'
)
on conflict (id) do update
set name = excluded.name;
