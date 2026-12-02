begin;

create table if not exists public.crochetera_perfiles (
  usuaria_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 0 check (revision >= 0),
  datos jsonb not null check (jsonb_typeof(datos) = 'object')
);

alter table public.crochetera_perfiles enable row level security;
revoke all on public.crochetera_perfiles from public, anon, authenticated;
grant select, insert, update on public.crochetera_perfiles to authenticated;

drop policy if exists crochetera_leer_perfil on public.crochetera_perfiles;
create policy crochetera_leer_perfil on public.crochetera_perfiles
  for select to authenticated using ((select auth.uid()) = usuaria_id);

drop policy if exists crochetera_crear_perfil on public.crochetera_perfiles;
create policy crochetera_crear_perfil on public.crochetera_perfiles
  for insert to authenticated with check ((select auth.uid()) = usuaria_id);

drop policy if exists crochetera_editar_perfil on public.crochetera_perfiles;
create policy crochetera_editar_perfil on public.crochetera_perfiles
  for update to authenticated using ((select auth.uid()) = usuaria_id)
  with check ((select auth.uid()) = usuaria_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('crochetera-fotos', 'crochetera-fotos', false, 4194304, array['image/jpeg'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists crochetera_fotos_leer on storage.objects;
create policy crochetera_fotos_leer on storage.objects for select to authenticated
  using (bucket_id = 'crochetera-fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists crochetera_fotos_crear on storage.objects;
create policy crochetera_fotos_crear on storage.objects for insert to authenticated
  with check (bucket_id = 'crochetera-fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text);


drop policy if exists crochetera_fotos_borrar on storage.objects;
create policy crochetera_fotos_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'crochetera-fotos'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;