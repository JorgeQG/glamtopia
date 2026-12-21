-- Las fichas de muestra no tienen dueña que confirme: una reserva con ellas
-- quedaría "por confirmar" para siempre. Se rechaza en la base, no solo en la pantalla.
create or replace function public.block_sample_booking()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from pros where id = new.pro_id and is_sample) then
    raise exception 'Perfil de muestra: no recibe reservas. Elige a otra profesional.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_block_sample on public.bookings;
create trigger bookings_block_sample
  before insert on public.bookings
  for each row execute function public.block_sample_booking();
