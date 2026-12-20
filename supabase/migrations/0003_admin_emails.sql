-- Correos que quedan como equipo (admin) al crear su cuenta.
-- La tabla no tiene políticas: solo se edita desde SQL.
create table admin_emails (email text primary key check (email = lower(email)));
alter table admin_emails enable row level security;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'phone',
    case when exists (select 1 from admin_emails where email = lower(new.email)) then 'admin' else 'client' end::app_role
  );
  return new;
end $$;

-- Para agregar un correo (en minúsculas), desde el editor SQL:
--   insert into admin_emails (email) values ('correo@ejemplo.com') on conflict do nothing;

-- Si la cuenta ya existe, se sube ahora.
select set_config('glamtopia.allow_role_change', 'on', true);
update profiles set role = 'admin'
where id in (select u.id from auth.users u join admin_emails a on a.email = lower(u.email));
