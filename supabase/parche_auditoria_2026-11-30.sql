-- MyIVA · Parche auditoría 2026-11-30 (SEG-02 / SEG-04)
-- Supabase → SQL Editor → pegar todo → Run. Se puede volver a correr sin romper nada.
--
-- Qué cambia: sólo un usuario con perfil ACTIVO puede leer tablas y usar los buckets ddjj / crudos.
-- Una cuenta creada por registro público (queda inactiva por el trigger nuevo_usuario) o un usuario
-- dado de baja ya no ve nada, aunque tenga sesión.
-- Qué NO cambia: los usuarios activos siguen viendo y haciendo exactamente lo mismo que hoy.
-- No toca contraseñas, ni la cartera de liquidaciones/cruces/compensaciones (seguridad_prod.sql).

-- 1) ¿El usuario logueado tiene perfil activo?
create or replace function public.es_activo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and activo);
$$;
revoke execute on function public.es_activo() from public, anon;
grant execute on function public.es_activo() to authenticated;

-- 2) SEG-04: lectura de tablas sólo para usuarios activos.
-- perfiles: cada uno puede leer su propia fila (la app la necesita al entrar para avisar "usuario desactivado").
drop policy if exists "leer" on public.perfiles;
create policy "leer" on public.perfiles for select to authenticated
  using (id = auth.uid() or public.es_activo());

do $$
declare t text;
begin
  foreach t in array array['clientes', 'apocrifos', 'config'] loop
    execute format('drop policy if exists "leer" on public.%I', t);
    execute format('create policy "leer" on public.%I for select to authenticated using (public.es_activo())', t);
  end loop;
end $$;

-- 3) SEG-02: buckets ddjj y crudos sólo para usuarios activos.
-- (Las carpetas usan el nombre del cliente normalizado, así que el filtro por cartera queda para otro paso.)
drop policy if exists "ddjj equipo" on storage.objects;
create policy "ddjj equipo" on storage.objects for all to authenticated
  using (bucket_id = 'ddjj' and public.es_activo())
  with check (bucket_id = 'ddjj' and public.es_activo());

drop policy if exists "crudos equipo" on storage.objects;
create policy "crudos equipo" on storage.objects for all to authenticated
  using (bucket_id = 'crudos' and public.es_activo())
  with check (bucket_id = 'crudos' and public.es_activo());

-- Restos de acceso_pruebas.sql (por si alguna vez se corrió): fuera.
do $$
declare t text;
begin
  foreach t in array array['perfiles', 'clientes', 'apocrifos', 'config', 'auditoria', 'liquidaciones', 'cruces', 'compensaciones', 'ddjj_pdf'] loop
    execute format('drop policy if exists "pruebas" on public.%I', t);
  end loop;
end $$;
drop policy if exists "ddjj pruebas" on storage.objects;
drop policy if exists "crudos pruebas" on storage.objects;

-- Verificación: tiene que listar "leer" con es_activo y las de storage con es_activo.
select schemaname, tablename, policyname, qual
from pg_policies
where (schemaname = 'public' and policyname in ('leer', 'pruebas'))
   or (schemaname = 'storage' and (policyname like '%equipo%' or policyname like '%pruebas%'))
order by 1, 2, 3;
