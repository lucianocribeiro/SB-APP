-- MyIVA · Eliminar usuarios desde Usuarios y roles (botón «Eliminar»)
-- Supabase → SQL Editor → pegar todo → Run. Se puede volver a correr sin romper nada.
--
-- Sólo un administrador activo puede usarla; no permite eliminarse a uno mismo ni eliminar un usuario activo
-- (primero hay que suspenderlo). Borra el usuario de Authentication; su perfil se borra en cascada.
-- Sus clientes quedan sin usuario (Pendientes de asignación). Liquidaciones, cruces y auditoría no se tocan.
create or replace function public.admin_eliminar_usuario(p_email text) returns boolean
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid; nom text; act boolean;
begin
  if not public.es_admin() then
    raise exception 'Sólo un administrador puede eliminar usuarios';
  end if;
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is null then
    raise exception 'No hay usuario con el mail %', p_email;
  end if;
  if uid = auth.uid() then
    raise exception 'No podés eliminar tu propio usuario';
  end if;
  select nombre, activo into nom, act from public.perfiles where id = uid;
  if coalesce(act, false) then
    raise exception 'Primero suspendé el usuario';
  end if;
  if nom is not null then
    update public.clientes set usuario = null where usuario = nom;
  end if;
  delete from auth.users where id = uid;
  return true;
end $$;
revoke all on function public.admin_eliminar_usuario(text) from public, anon;
grant execute on function public.admin_eliminar_usuario(text) to authenticated;
