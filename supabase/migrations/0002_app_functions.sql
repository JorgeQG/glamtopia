-- Glamtopía: lo que necesita la app para funcionar contra la base.
-- * Columnas de "foto" (snapshot) para mostrar sin exponer perfiles ajenos.
-- * Profesionales de muestra (sin cuenta) para que la vitrina no parta vacía.
-- * Reserva de un evento completo con el precio calculado en la base.
-- * Avisos automáticos (triggers) y acciones del equipo.

-- ───────────────────────── Columnas nuevas ─────────────────────────

alter table pros alter column profile_id drop not null;
alter table pros add column is_sample boolean not null default false;
alter table pros add column phone text not null default '';
alter table pros add column hygiene_notes text not null default '';
alter table pros add constraint pros_owner_or_sample check (profile_id is not null or is_sample);

alter table bookings add column query jsonb not null default '{}';
alter table bookings add column price_lines jsonb not null default '[]';
alter table bookings add column arrival_min int not null default 0;
alter table bookings add column start_min int not null default 0;
alter table bookings add column end_min int not null default 0;
alter table bookings add column client_name text not null default '';
alter table bookings alter column code set default 'GL-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));

alter table reviews add column author_name text not null default '';
alter table questions add column author_name text not null default '';

-- ───────────────────────── Apoyo ─────────────────────────

-- "Valentina S." a partir del nombre completo.
create function short_name(full_name text) returns text
language sql immutable as $$
  select case
    when coalesce(trim(full_name), '') = '' then 'Clienta'
    when position(' ' in trim(full_name)) = 0 then trim(full_name)
    else split_part(trim(full_name), ' ', 1) || ' ' || left(split_part(trim(full_name), ' ', 2), 1) || '.'
  end
$$;

create function notify_user(p_user uuid, p_text text, p_href text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, text, href) select p_user, p_text, p_href where p_user is not null
$$;

create function notify_pro(p_pro uuid, p_text text, p_href text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, text, href)
  select profile_id, p_text, p_href from pros where id = p_pro and profile_id is not null
$$;

create function notify_admins(p_text text, p_href text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, text, href) select id, p_text, p_href from profiles where role = 'admin'
$$;

-- El cambio de rol al postular lo hace un trigger, no la persona.
create or replace function guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role <> old.role and not is_admin()
     and coalesce(current_setting('glamtopia.allow_role_change', true), '') <> 'on' then
    raise exception 'Solo el equipo puede cambiar roles';
  end if;
  return new;
end $$;

-- Un perfil ajeno nunca es visible, pero el nombre de pila sí (para chat y opiniones).
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.raw_user_meta_data->>'phone');
  return new;
end $$;

-- Vitrina: las de muestra también se ven si están verificadas.
create or replace function pro_is_listed(p pros) returns boolean
language sql immutable as $$
  select p.verification_status = 'verified' and p.suspended_at is null
$$;

-- ───────────────────────── Triggers de avisos ─────────────────────────

create function on_pro_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.profile_id is not null then
    perform set_config('glamtopia.allow_role_change', 'on', true);
    update profiles set role = 'pro' where id = new.profile_id and role = 'client';
    perform set_config('glamtopia.allow_role_change', 'off', true);
  end if;
  if new.verification_status = 'in_review' then
    perform notify_admins(new.display_name || ' envió su postulación para revisión.', '/admin?s=verificacion');
    insert into admin_log (actor_id, action, target) values (new.profile_id, 'postulacion', new.display_name);
  end if;
  return new;
end $$;
create trigger pros_after_insert after insert on pros for each row execute function on_pro_created();

create function on_question_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare p pros;
begin
  select * into p from pros where id = new.pro_id;
  if tg_op = 'INSERT' then
    perform notify_pro(new.pro_id, 'Te hicieron una pregunta nueva.', '/panel?s=preguntas');
  elsif old.answer is null and new.answer is not null then
    perform notify_user(new.author_id, split_part(p.display_name, ' ', 1) || ' respondió tu pregunta.', '/profesional/' || p.slug || '#preguntas');
  end if;
  return new;
end $$;
create trigger questions_notify after insert or update of answer on questions for each row execute function on_question_change();

create function fill_question_author() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.author_name := short_name((select full_name from profiles where id = new.author_id));
  if tg_op = 'UPDATE' and new.answer is distinct from old.answer then new.answered_at := now(); end if;
  return new;
end $$;
create trigger questions_fill before insert or update on questions for each row execute function fill_question_author();

create function on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare b bookings;
begin
  select * into b from bookings where id = new.booking_id;
  if new.sender <> 'pro' then
    perform notify_pro(b.pro_id, 'Mensaje nuevo de ' || split_part(b.client_name, ' ', 1) || ' (' || b.code || ').', '/panel/reserva/' || b.id);
  end if;
  if new.sender <> 'client' then
    perform notify_user(b.client_id, 'Mensaje nuevo sobre tu reserva ' || b.code || '.', '/cuenta/reserva/' || b.id);
  end if;
  return new;
end $$;
create trigger messages_notify after insert on messages for each row execute function on_message();

create function on_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.author_name := short_name((select full_name from profiles where id = new.author_id));
  perform notify_pro(new.pro_id, 'Recibiste una opinión de ' || new.rating || ' estrellas.', '/panel?s=reputacion');
  return new;
end $$;
create trigger reviews_fill before insert on reviews for each row execute function on_review();

-- ───────────────────────── Calendario público (sin datos personales) ─────────────────────────

create function pro_calendar() returns table (pro_id uuid, service_date date, arrival_min int, end_min int, status booking_status)
language sql stable security definer set search_path = public as $$
  select pro_id, service_date, arrival_min, end_min, status from bookings
  where status in ('pending_payment','confirmed','acknowledged','trial_pending','in_progress')
    and service_date >= current_date - 1
$$;

-- ───────────────────────── Reservar un evento ─────────────────────────

-- Una reserva por profesional, todas con el mismo evento. El precio se calcula aquí,
-- con los precios guardados; lo que manda el navegador solo sirve para el cronograma.
create function create_event(p_query jsonb, p_parts jsonb, p_access jsonb, p_notes text, p_pay_full boolean)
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

    services := 0; lines := '[]';
    for par in select * from jsonb_array_elements(q->'participants') loop
      for cat in select * from jsonb_array_elements_text(par->'services') loop
        select price_per_person_clp into price from pro_services where pro_id = pr.id and category = cat and published;
        if not found then raise exception '% no ofrece ese servicio', pr.display_name; end if;
        amount := round(price * case
          when cat in ('hair_styling','hair_bridal','hair_blowout','hair_cut') then
            case par->>'hairLength' when 'medium' then 1.15 when 'long' then 1.3 when 'extra_long' then 1.5 else 1 end
          else 1 end);
        services := services + amount;
        lines := lines || jsonb_build_object('label', (par->>'label') || ': ' || cat, 'amountClp', amount);
      end loop;
    end loop;

    select travel_fee_clp into travel from pro_coverage where pro_id = pr.id and commune = q->>'commune';
    if not found then raise exception '% no cubre esa comuna', pr.display_name; end if;
    if travel > 0 then lines := lines || jsonb_build_object('label', 'Traslado a ' || (q->>'commune'), 'amountClp', travel); end if;

    kit := 0;
    for v_need in select * from jsonb_array_elements_text(coalesce(q->'missingSpace', '[]')) loop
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

-- ───────────────────────── Estados de la reserva ─────────────────────────

create or replace function transition_booking(p_booking uuid, p_to booking_status, p_note text default null)
returns bookings
language plpgsql security definer set search_path = public as $$
declare
  b bookings;
  actor text;
  days_before int;
  penalties int;
  msg text;
begin
  select * into b from bookings where id = p_booking for update;
  if not found then raise exception 'Reserva no encontrada'; end if;

  if is_admin() then actor := 'admin';
  elsif b.pro_id = current_pro_id() then actor := 'pro';
  elsif b.client_id = auth.uid() then actor := 'client';
  else raise exception 'Sin permiso sobre esta reserva';
  end if;

  if not booking_can_transition(b.status, p_to) then
    raise exception 'Transición no permitida: % → %', b.status, p_to;
  end if;
  if actor = 'pro' and p_to not in ('acknowledged','trial_pending','rejected','completed','cancelled') then
    raise exception 'La profesional no puede pasar a %', p_to;
  end if;
  if actor = 'client' and p_to not in ('cancelled','disputed','in_progress') then
    raise exception 'El cliente no puede pasar a %', p_to;
  end if;
  if actor = 'client' and p_to = 'in_progress' and (b.pro_arrived_at is null or b.balance_paid_at is null) then
    raise exception 'Para comenzar, la profesional marca su llegada y se paga el saldo';
  end if;

  if p_to = 'cancelled' then
    days_before := b.service_date - (now() at time zone 'America/Santiago')::date;
    b.cancelled_by := actor;
    b.refund_rate := case when actor in ('pro','admin') or days_before > 7 then 1 else 0 end;
  elsif p_to = 'rejected' then
    b.cancelled_by := 'pro';
    b.refund_rate := 1;
  end if;

  if actor = 'pro' and p_to in ('rejected','cancelled') then
    select count(*) into penalties from pro_penalties where pro_id = b.pro_id;
    insert into pro_penalties (pro_id, kind, reason)
    values (b.pro_id, case when penalties = 0 then 'warning' else 'surcharge' end::penalty_kind,
            case when p_to = 'rejected' then 'Rechazó ' else 'Canceló ' end || b.code);
  end if;

  update bookings set status = p_to, cancelled_by = b.cancelled_by, refund_rate = b.refund_rate
  where id = b.id returning * into b;

  msg := case p_to
    when 'acknowledged' then 'Tu profesional confirmó la reserva ' || b.code || '.'
    when 'trial_pending' then 'Tu profesional confirmó ' || b.code || '. Falta agendar la prueba de novia.'
    when 'rejected' then 'La profesional no puede atender ' || b.code || '. Te devolvemos el 100% y te ayudamos a buscar otra.'
    when 'completed' then 'Tu servicio ' || b.code || ' quedó como realizado. Cuéntanos cómo te fue.'
    when 'cancelled' then 'La reserva ' || b.code || ' fue cancelada.'
    else 'Tu reserva ' || b.code || ' cambió de estado.'
  end;
  if actor <> 'client' then perform notify_user(b.client_id, msg, '/cuenta/reserva/' || b.id); end if;
  if actor <> 'pro' then perform notify_pro(b.pro_id, 'La reserva ' || b.code || ' cambió: ' || p_to, '/panel/reserva/' || b.id); end if;
  if p_to = 'rejected' then perform notify_admins(b.code || ' rechazada: reembolso del 100% pendiente.', '/admin?s=dinero'); end if;
  if actor = 'client' and p_to = 'cancelled' then
    insert into admin_log (actor_id, action, target) values (auth.uid(), 'cancelada por la clienta', b.code);
  end if;
  if actor = 'admin' then
    insert into admin_log (actor_id, action, target, detail) values (auth.uid(), 'estado: ' || p_to, b.code, jsonb_build_object('note', p_note));
  end if;
  return b;
end $$;

-- La profesional confirma; si es novia y exige prueba, queda "falta la prueba".
create function pro_acknowledge(p_booking uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings; p pros; bride boolean;
begin
  select * into b from bookings where id = p_booking and pro_id = current_pro_id();
  if not found then raise exception 'Sin permiso sobre esta reserva'; end if;
  select * into p from pros where id = b.pro_id;
  select exists (
    select 1 from jsonb_array_elements(b.participants) x
    where lower(x->>'label') like 'novia%' or x->'services' ? 'makeup_bridal' or x->'services' ? 'hair_bridal'
  ) into bride;
  perform transition_booking(p_booking,
    case when p.trial_required_for_bridal and bride and b.trial_done_at is null then 'trial_pending' else 'acknowledged' end::booking_status);
end $$;

create or replace function schedule_trial(p_booking uuid, p_date date) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings;
begin
  update bookings set trial_date = p_date
  where id = p_booking and pro_id = current_pro_id() and status = 'trial_pending' and p_date < service_date
  returning * into b;
  if not found then raise exception 'No se puede agendar la prueba'; end if;
  perform notify_user(b.client_id, 'Tu prueba de novia quedó para el ' || to_char(p_date, 'DD-MM-YYYY') || '.', '/cuenta/reserva/' || b.id);
end $$;

create or replace function mark_trial_done(p_booking uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update bookings set trial_done_at = now(),
    status = case when status = 'trial_pending' then 'acknowledged'::booking_status else status end
  where id = p_booking and pro_id = current_pro_id() and status in ('trial_pending','acknowledged');
  if not found then raise exception 'No se puede registrar la prueba'; end if;
end $$;

create or replace function mark_arrived(p_booking uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings;
begin
  update bookings set pro_arrived_at = now()
  where id = p_booking and pro_id = current_pro_id() and status = 'acknowledged'
  returning * into b;
  if not found then raise exception 'No se puede marcar la llegada'; end if;
  perform notify_user(b.client_id, 'Tu profesional llegó (' || b.code || '). Confirma su llegada para comenzar.', '/cuenta/reserva/' || b.id);
end $$;

-- Pago del saldo (simulado: el sitio de pruebas no cobra).
create function pay_balance(p_booking uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings;
begin
  update bookings set balance_paid_at = now()
  where id = p_booking and client_id = auth.uid() and balance_paid_at is null
    and status in ('confirmed','acknowledged','trial_pending','in_progress')
  returning * into b;
  if not found then raise exception 'No se puede pagar el saldo'; end if;
  perform notify_pro(b.pro_id, 'Saldo pagado en ' || b.code || ': puedes comenzar.', '/panel/reserva/' || b.id);
end $$;

create or replace function report_incident(p_booking uuid, p_kind incident_kind, p_description text) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings;
begin
  select * into b from bookings where id = p_booking and client_id = auth.uid();
  if not found then raise exception 'Sin permiso sobre esta reserva'; end if;
  insert into incidents (booking_id, kind, description, reported_by)
  values (p_booking, p_kind, p_description, auth.uid());
  perform transition_booking(p_booking, 'disputed');
  perform notify_admins('Incidente en ' || b.code || '.', '/admin?s=incidentes');
end $$;

create or replace function report_review(p_review uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update reviews set reported_at = now() where id = p_review and pro_id = current_pro_id();
  if not found then raise exception 'No se puede reportar esta opinión'; end if;
  perform notify_admins('Una profesional reportó una opinión.', '/admin?s=opiniones');
end $$;

-- ───────────────────────── Equipo ─────────────────────────

create function admin_verify_pro(p_pro uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare p pros;
begin
  if not is_admin() then raise exception 'Solo el equipo'; end if;
  update pros set verification_status = case when p_approve then 'verified' else 'rejected' end::verification_status
  where id = p_pro returning * into p;
  update pro_documents set status = case when p_approve then 'approved' else 'rejected' end::doc_status,
    reviewed_by = auth.uid(), reviewed_at = now() where pro_id = p_pro;
  if p_approve then
    update portfolio_photos set approved_at = coalesce(approved_at, now()), approved_by = coalesce(approved_by, auth.uid()) where pro_id = p_pro;
    update pro_bank_accounts set approved_at = coalesce(approved_at, now()), approved_by = coalesce(approved_by, auth.uid()) where pro_id = p_pro;
  end if;
  perform notify_pro(p_pro, case when p_approve then 'Tu cuenta fue verificada. Tus servicios ya aparecen en la búsqueda.'
    else 'Tu postulación necesita cambios. Revisa los documentos.' end, '/panel');
  insert into admin_log (actor_id, action, target) values (auth.uid(), case when p_approve then 'verificación aprobada' else 'verificación rechazada' end, p.display_name);
end $$;

create function admin_resolve_incident(p_booking uuid, p_resolution text, p_refund numeric) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings;
begin
  if not is_admin() then raise exception 'Solo el equipo'; end if;
  update incidents set resolved_at = now(), resolution = p_resolution where booking_id = p_booking;
  perform transition_booking(p_booking, case when p_refund > 0 then 'cancelled' else 'completed' end::booking_status, p_resolution);
  update bookings set refund_rate = case when p_refund > 0 then p_refund else refund_rate end where id = p_booking returning * into b;
  perform notify_user(b.client_id, 'Resolvimos el incidente de ' || b.code || ': ' || p_resolution || '.', '/cuenta/reserva/' || b.id);
end $$;

create function admin_set_suspended(p_pro uuid, p_suspended boolean) returns void
language plpgsql security definer set search_path = public as $$
declare p pros;
begin
  if not is_admin() then raise exception 'Solo el equipo'; end if;
  update pros set suspended_at = case when p_suspended then now() end where id = p_pro returning * into p;
  insert into admin_log (actor_id, action, target) values (auth.uid(), case when p_suspended then 'suspendida' else 'reactivada' end, p.display_name);
end $$;

-- ───────────────────────── Permisos ─────────────────────────

revoke execute on all functions in schema public from public, anon;
grant execute on function auth_role(), is_admin(), current_pro_id(), pro_is_listed(pros),
  booking_can_transition(booking_status, booking_status), short_name(text), pro_calendar() to anon, authenticated;
grant execute on function create_event(jsonb, jsonb, jsonb, text, boolean), transition_booking(uuid, booking_status, text),
  pro_acknowledge(uuid), schedule_trial(uuid, date), mark_trial_done(uuid), mark_arrived(uuid), pay_balance(uuid),
  report_incident(uuid, incident_kind, text), submit_review(uuid, int, text), report_review(uuid),
  admin_verify_pro(uuid, boolean), admin_resolve_incident(uuid, text, numeric), admin_set_suspended(uuid, boolean)
  to authenticated;
