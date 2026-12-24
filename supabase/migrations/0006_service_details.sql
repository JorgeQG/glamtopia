-- La ficha completa de cada servicio ("armar un servicio") y perfiles de prueba.
-- * pro_services.details: pasos, adicionales, precio por grupo, largo de pelo,
--   alérgenos, requisitos del lugar y cuidados. Forma: ServiceDetails en src/lib/domain/types.ts.
-- * create_event calcula con esa ficha lo mismo que src/lib/domain/pricing.ts.
-- * La profesional puede elegir su comisión (15 a 30%, lo limita la columna).
-- * Una ficha de muestra con cuenta de prueba sí recibe reservas.
-- Los servicios sin ficha siguen cotizando igual que antes.

-- ───────────────────────── Ficha del servicio ─────────────────────────

create function service_details_ok(d jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(d) = 'object'
    and coalesce((d->>'minPeople')::int, 1) between 1 and 40
    and not exists (select 1 from jsonb_array_elements(coalesce(d->'extras', '[]')) e
      where coalesce((e->>'priceClp')::int, -1) not between 0 and 2000000
         or coalesce((e->>'minutes')::int, -1) not between 0 and 120
         or char_length(coalesce(e->>'name', '')) not between 1 and 40
         or coalesce(e->>'id', '') = '')
    and not exists (select 1 from jsonb_array_elements(coalesce(d->'tiers', '[]')) t
      where coalesce((t->>'priceClp')::int, 0) not between 1000 and 2000000
         or coalesce((t->>'from')::int, 0) not between 2 and 40)
    and not exists (select 1 from jsonb_each_text(coalesce(d->'hairPct', '{}')) h
      where h.value::int not between 0 and 150)
$$;
-- La usa el CHECK de pro_services: necesita permiso quien guarda.
revoke execute on function service_details_ok(jsonb) from public, anon;
grant execute on function service_details_ok(jsonb) to authenticated, service_role;

alter table pro_services add column details jsonb not null default '{}';
alter table pro_services add constraint pro_services_details_ok check (service_details_ok(details));

-- ───────────────────────── Campos protegidos ─────────────────────────

create or replace function guard_pro_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_admin() then return new; end if;
  -- Desde el editor SQL (sin sesión) no hay a quién frenar.
  if auth.uid() is null then return new; end if;
  if new.verification_status is distinct from old.verification_status
     and not (old.verification_status in ('draft','rejected') and new.verification_status = 'in_review') then
    raise exception 'Solo el equipo cambia la verificación';
  end if;
  if new.suspended_at is distinct from old.suspended_at
     or new.is_sample is distinct from old.is_sample
     or new.profile_id is distinct from old.profile_id then
    raise exception 'Campo administrado por el equipo';
  end if;
  -- El promedio lo cambia el trigger de opiniones, que corre dentro de otro trigger.
  if (new.rating is distinct from old.rating or new.review_count <> old.review_count) and pg_trigger_depth() < 2 then
    raise exception 'Campo administrado por el equipo';
  end if;
  return new;
end $$;

-- ───────────────────────── Fichas de muestra ─────────────────────────

-- Sin dueña nadie confirma; con una cuenta de prueba enlazada, sí.
create or replace function block_sample_booking() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from pros where id = new.pro_id and is_sample and profile_id is null) then
    raise exception 'Perfil de muestra: no recibe reservas. Elige a otra profesional.'
      using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- ───────────────────────── Reservar un evento ─────────────────────────

create or replace function create_event(p_query jsonb, p_parts jsonb, p_access jsonb, p_notes text, p_pay_full boolean)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  tz constant text := 'America/Santiago';
  ev uuid;
  me profiles;
  prt jsonb;
  q jsonb;
  par jsonb;
  cat text;
  v_need text;
  pr pros;
  d date;
  price int;
  amount int;
  services int;
  travel int;
  kit int;
  trial int;
  early int;
  total int;
  net int;
  comm int;
  balance int;
  lines jsonb;
  arr int; st int; en int;
  b bookings;
  n int := 0;
  det jsonb;
  ext jsonb;
  people int;
  tier int;
  needs text[];
  needs_all boolean;
begin
  select * into me from profiles where id = auth.uid();
  if not found then raise exception 'Ingresa para reservar'; end if;
  if jsonb_array_length(coalesce(p_parts, '[]')) = 0 then raise exception 'El evento no tiene profesionales'; end if;

  insert into events (client_id, query) values (me.id, p_query) returning id into ev;

  for prt in select * from jsonb_array_elements(p_parts) loop
    q := prt->'query';
    d := (q->>'date')::date;
    arr := (prt->>'arrival_min')::int; st := (prt->>'start_min')::int; en := (prt->>'end_min')::int;

    select * into pr from pros where id = (prt->>'pro_id')::uuid;
    if not found or not pro_is_listed(pr) then raise exception 'Una de las profesionales ya no está disponible'; end if;
    if not ((q->>'venueType')::venue_type = any (pr.venue_types)) then raise exception '% no atiende en ese tipo de lugar', pr.display_name; end if;
    if jsonb_array_length(q->'participants') > pr.max_people then raise exception '% atiende hasta % personas', pr.display_name, pr.max_people; end if;
    if d = any (pr.blocked_dates) then raise exception '% no atiende ese día', pr.display_name; end if;
    if not (arr < st and st < en) then raise exception 'Horario inválido'; end if;
    if ((d::timestamp + make_interval(mins => arr)) at time zone tz) < now() + make_interval(hours => pr.min_notice_hours) then
      raise exception '% necesita al menos % horas de aviso', pr.display_name, pr.min_notice_hours;
    end if;

    services := 0; lines := '[]'; needs := '{}'; needs_all := false;
    for par in select * from jsonb_array_elements(q->'participants') loop
      for cat in select * from jsonb_array_elements_text(par->'services') loop
        select price_per_person_clp, details into price, det from pro_services where pro_id = pr.id and category = cat and published;
        if not found then raise exception '% no ofrece ese servicio', pr.display_name; end if;
        select count(*) into people from jsonb_array_elements(q->'participants') x where x->'services' ? cat;
        if people < coalesce((det->>'minPeople')::int, 1) then
          raise exception '% pide un mínimo de % personas para uno de los servicios', pr.display_name, det->>'minPeople';
        end if;
        -- Precio por grupo: rige el tramo más alto que se alcanza.
        select (t->>'priceClp')::int into tier from jsonb_array_elements(coalesce(det->'tiers', '[]')) t
          where (t->>'from')::int <= people order by (t->>'from')::int desc limit 1;
        price := coalesce(tier, price);
        amount := round(price * case
          when cat in ('hair_styling','hair_bridal','hair_blowout','hair_cut') then
            1 + case par->>'hairLength'
              when 'medium' then coalesce((det->'hairPct'->>'medium')::int, 15)
              when 'long' then coalesce((det->'hairPct'->>'long')::int, 30)
              when 'extra_long' then coalesce((det->'hairPct'->>'extra_long')::int, 50)
              else 0 end / 100.0
          else 1 end);
        services := services + amount;
        lines := lines || jsonb_build_object('label', (par->>'label') || ': ' || cat, 'amountClp', amount);
        -- Adicionales elegidos: nombre y precio salen de lo guardado, no del navegador.
        for ext in select * from jsonb_array_elements(coalesce(det->'extras', '[]')) loop
          if coalesce(par->'extras', '[]') ? (ext->>'id') then
            services := services + (ext->>'priceClp')::int;
            lines := lines || jsonb_build_object('label', (par->>'label') || ': ' || (ext->>'name'), 'amountClp', (ext->>'priceClp')::int);
          end if;
        end loop;
        if coalesce(jsonb_typeof(det->'needs'), 'null') = 'null' then needs_all := true;
        else needs := needs || array(select jsonb_array_elements_text(det->'needs')); end if;
      end loop;
    end loop;

    select travel_fee_clp into travel from pro_coverage where pro_id = pr.id and commune = q->>'commune';
    if not found then raise exception '% no cubre esa comuna', pr.display_name; end if;
    if travel > 0 then lines := lines || jsonb_build_object('label', 'Traslado a ' || (q->>'commune'), 'amountClp', travel); end if;

    kit := 0;
    for v_need in select * from jsonb_array_elements_text(coalesce(q->'missingSpace', '[]')) loop
      -- Solo cuenta lo que usan los servicios pedidos.
      continue when not needs_all and not (v_need = any (needs));
      select price_clp into price from pro_kit where pro_id = pr.id and pro_kit.need = v_need;
      if not found then raise exception '% no lleva kit para lo que falta en el lugar', pr.display_name; end if;
      kit := kit + price;
    end loop;
    if kit > 0 then lines := lines || jsonb_build_object('label', 'Kit para el lugar (luz, silla, etc.)', 'amountClp', kit); end if;

    trial := case when coalesce((q->>'wantsTrial')::boolean, false) and pr.trial_offered then pr.trial_price_clp else 0 end;
    if trial > 0 then lines := lines || jsonb_build_object('label', 'Prueba previa de novia', 'amountClp', trial); end if;

    early := case when st < 7 * 60 then round(services * pr.early_start_surcharge_pct / 100.0) else 0 end;
    if early > 0 then lines := lines || jsonb_build_object('label', 'Inicio antes de las 7:00', 'amountClp', early); end if;

    total := services + travel + kit + trial + early;
    net := round(total / 1.19);
    comm := round(net * pr.commission_rate / 100.0);
    balance := round(total * 0.5);

    insert into bookings (
      event_id, pro_id, client_id, client_name, status, venue_type, commune, service_date,
      arrival_at, starts_at, ready_by, arrival_min, start_min, end_min,
      participants, schedule, access, beauty_notes, query, price_lines,
      services_clp, travel_fee_clp, kit_clp, trial_clp, early_surcharge_clp,
      total_clp, net_total_clp, commission_rate, commission_clp, pro_payout_clp, deposit_clp,
      deposit_paid_at, balance_paid_at, ack_deadline
    ) values (
      ev, pr.id, me.id, coalesce(nullif(me.full_name, ''), 'Clienta'), 'confirmed', (q->>'venueType')::venue_type, q->>'commune', d,
      (d::timestamp + make_interval(mins => arr)) at time zone tz,
      (d::timestamp + make_interval(mins => st)) at time zone tz,
      (d::timestamp + make_interval(mins => en)) at time zone tz,
      arr, st, en,
      q->'participants', coalesce(prt->'lanes', '[]'), coalesce(p_access, '{}'), coalesce(p_notes, ''), q, lines,
      services, travel, kit, trial, early,
      total, net, pr.commission_rate, comm, net - comm, total - balance,
      now(), case when p_pay_full then now() end, now() + interval '1 day'
    ) returning * into b;

    perform notify_pro(pr.id, 'Nueva reserva pagada ' || b.code || ' para el ' || to_char(d, 'DD-MM-YYYY') || '. Confírmala antes del final de mañana.', '/panel/reserva/' || b.id);
    n := n + 1;
  end loop;

  perform notify_user(me.id, 'Pagaste tu evento. ' || case when n = 1 then 'La profesional confirmará' else 'Las profesionales confirmarán' end || ' antes del final de mañana.', '/cuenta');
  return ev;
exception
  when exclusion_violation then raise exception 'Una de las profesionales ya tiene otro evento a esa hora';
end $$;
