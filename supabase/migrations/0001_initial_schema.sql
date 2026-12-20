-- Glamtopía: esquema inicial.
--
-- Reglas:
-- * RLS activado en todas las tablas. Sin política = sin acceso.
-- * `bookings` solo se escribe con funciones SECURITY DEFINER (nunca insert/update directo).
-- * Dinero en CLP enteros, IVA incluido; el reparto se congela en la reserva.
-- * Las listas cerradas replican src/lib/domain/catalog.ts.

create extension if not exists btree_gist;

-- ───────────────────────── Tipos ─────────────────────────

create type app_role as enum ('client', 'pro', 'admin');
create type verification_status as enum ('draft', 'in_review', 'verified', 'rejected');
create type venue_type as enum ('home', 'hotel', 'event_center', 'office');
create type booking_status as enum (
  'pending_payment', 'expired', 'confirmed', 'acknowledged', 'trial_pending',
  'rejected', 'in_progress', 'completed', 'cancelled', 'disputed'
);
create type incident_kind as enum ('allergic_reaction', 'late_arrival', 'no_show', 'result_not_as_agreed', 'damage');
create type doc_status as enum ('pending', 'approved', 'rejected');
create type penalty_kind as enum ('warning', 'surcharge', 'suspension');
create type message_sender as enum ('client', 'pro', 'team');

-- ───────────────────────── Personas ─────────────────────────

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role app_role not null default 'client',
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now()
);

-- La profesional (en Eatopía, "chefs").
create table pros (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references profiles on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  display_name text not null,
  headline text not null default '',
  bio text not null default '',
  home_commune text not null,
  years_experience int not null default 0 check (years_experience between 0 and 60),
  specialties text[] not null default '{}',
  brands text[] not null default '{}',
  verification_status verification_status not null default 'draft',
  venue_types venue_type[] not null default '{home}',
  team_size int not null default 1 check (team_size between 1 and 6),
  max_people int not null default 6 check (max_people between 1 and 40),
  min_notice_hours int not null default 48 check (min_notice_hours between 12 and 720),
  early_start_surcharge_pct int not null default 0 check (early_start_surcharge_pct between 0 and 50),
  trial_offered boolean not null default false,
  trial_price_clp int not null default 0 check (trial_price_clp >= 0),
  trial_required_for_bridal boolean not null default false,
  commission_rate int not null default 20 check (commission_rate between 15 and 30),
  blocked_dates date[] not null default '{}',
  -- Reputación calculada (la mantiene el trigger de reviews).
  rating numeric(2,1),
  review_count int not null default 0,
  accepted_terms_at timestamptz,
  suspended_at timestamptz,
  created_at timestamptz not null default now()
);

-- Datos bancarios: tabla aparte para que nunca salgan en la vitrina.
create table pro_bank_accounts (
  pro_id uuid primary key references pros on delete cascade,
  holder text not null,
  bank text not null,
  account text not null,
  approved_at timestamptz,
  approved_by uuid references profiles
);

create table pro_documents (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references pros on delete cascade,
  label text not null,
  storage_path text not null,           -- bucket privado 'documents', <pro_id>/<uuid>
  status doc_status not null default 'pending',
  reviewed_by uuid references profiles,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table pro_services (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references pros on delete cascade,
  category text not null check (category in (
    'makeup_social','makeup_bridal','makeup_men','makeup_fx','hair_styling','hair_bridal','hair_blowout',
    'hair_cut','hair_kids','barber','nails_manicure','nails_gel','nails_pedicure','brows','lashes')),
  name text not null check (char_length(name) <= 40),
  price_per_person_clp int not null check (price_per_person_clp > 0),
  minutes int not null check (minutes between 10 and 240),
  includes text not null default '',
  published boolean not null default false,
  unique (pro_id, category)
);

-- Portafolio: cada foto la aprueba el equipo (autoría y consentimiento).
create table portfolio_photos (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references pros on delete cascade,
  storage_path text not null,           -- bucket público 'portfolio', <pro_id>/<uuid>.jpg
  caption text not null default '',
  category text not null,
  approved_at timestamptz,
  approved_by uuid references profiles,
  created_at timestamptz not null default now()
);

-- Cobertura por comuna con su cargo de traslado.
create table pro_coverage (
  pro_id uuid not null references pros on delete cascade,
  commune text not null,
  travel_fee_clp int not null default 0 check (travel_fee_clp >= 0),
  primary key (pro_id, commune)
);

-- Kit que trae para lo que falta en el lugar. Sin fila = no lo trae.
create table pro_kit (
  pro_id uuid not null references pros on delete cascade,
  need text not null check (need in ('outlets','natural_light','chair','table','sink')),
  price_clp int not null default 0 check (price_clp >= 0),
  primary key (pro_id, need)
);

-- Horario semanal (0 = domingo), hora de Santiago.
create table pro_availability (
  pro_id uuid not null references pros on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time),
  primary key (pro_id, weekday, start_time)
);

create table pro_penalties (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references pros on delete cascade,
  kind penalty_kind not null,
  reason text not null,
  created_by uuid references profiles,
  created_at timestamptz not null default now()
);

-- Recintos (hoteles, centros de eventos). Entidad nueva respecto de Eatopía.
create table venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type venue_type not null,
  commune text not null,
  access_rules text not null default '',
  earliest_access time,
  partner boolean not null default false
);

-- ───────────────────────── Reservas ─────────────────────────

-- Un evento agrupa las reservas pagadas juntas (varias profesionales, un pago).
create table events (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles on delete restrict,
  query jsonb not null,                 -- EventQuery: personas, servicios, lugar, hora
  created_at timestamptz not null default now()
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete restrict,
  code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  pro_id uuid not null references pros on delete restrict,
  client_id uuid not null references profiles on delete restrict,
  status booking_status not null default 'pending_payment',
  venue_type venue_type not null,
  venue_id uuid references venues,
  commune text not null,
  service_date date not null,
  arrival_at timestamptz not null,      -- llegada y montaje
  starts_at timestamptz not null,
  ready_by timestamptz not null,        -- "todas listas a las"
  participants jsonb not null,          -- [{label, services[], hair_length}]
  schedule jsonb not null,              -- carriles calculados al reservar (congelados)
  access jsonb not null,                -- recinto, habitación, contacto, indicaciones (nunca en URL)
  beauty_notes text not null default '',-- alergias, piel; solo la profesional asignada
  -- Dinero, congelado al reservar (CLP enteros, IVA incluido):
  services_clp int not null check (services_clp >= 0),
  travel_fee_clp int not null default 0 check (travel_fee_clp >= 0),
  kit_clp int not null default 0 check (kit_clp >= 0),
  trial_clp int not null default 0 check (trial_clp >= 0),
  early_surcharge_clp int not null default 0 check (early_surcharge_clp >= 0),
  total_clp int not null,
  net_total_clp int not null,
  commission_rate int not null check (commission_rate between 15 and 30),
  commission_clp int not null,
  pro_payout_clp int not null,
  deposit_clp int not null,
  deposit_paid_at timestamptz,
  balance_paid_at timestamptz,
  trial_date date,
  trial_done_at timestamptz,
  ack_deadline timestamptz not null,
  pro_arrived_at timestamptz,
  refund_rate numeric(3,2) check (refund_rate between 0 and 1),
  cancelled_by text check (cancelled_by in ('client','pro','admin')),
  created_at timestamptz not null default now(),
  check (total_clp = services_clp + travel_fee_clp + kit_clp + trial_clp + early_surcharge_clp),
  check (pro_payout_clp = net_total_clp - commission_clp),
  check (ready_by > starts_at and starts_at >= arrival_at),
  -- Bloque que ocupa en la agenda: llegada y término con 60 min de traslado (lo fija un trigger).
  hold_from timestamptz not null,
  hold_to timestamptz not null,
  -- Una profesional no puede tener dos eventos que se topen.
  constraint bookings_no_overlap exclude using gist (
    pro_id with =,
    tstzrange(hold_from, hold_to) with &&
  ) where (status in ('pending_payment','confirmed','acknowledged','trial_pending','in_progress'))
);

create function set_booking_hold() returns trigger
language plpgsql as $$
begin
  new.hold_from := new.arrival_at - interval '60 minutes';
  new.hold_to := new.ready_by + interval '60 minutes';
  return new;
end $$;

create trigger bookings_set_hold
  before insert or update of arrival_at, ready_by on bookings
  for each row execute function set_booking_hold();
create index bookings_client_idx on bookings (client_id);
create index bookings_pro_idx on bookings (pro_id, service_date);
create index bookings_event_idx on bookings (event_id);

create table incidents (
  booking_id uuid primary key references bookings on delete restrict,
  kind incident_kind not null,
  description text not null,
  reported_by uuid references profiles,
  reported_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolution text
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings,
  pro_id uuid not null references pros,
  author_id uuid not null references profiles,
  rating int not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  photo_path text,                      -- con consentimiento de quien aparece
  reported_at timestamptz,              -- la profesional la reportó
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);

-- Preguntas públicas en la ficha de la profesional.
create table questions (
  id uuid primary key default gen_random_uuid(),
  pro_id uuid not null references pros on delete cascade,
  author_id uuid not null references profiles,
  text text not null check (char_length(text) between 3 and 500),
  answer text check (char_length(answer) <= 1000),
  created_at timestamptz not null default now(),
  answered_at timestamptz
);

-- Chat por reserva entre cliente, profesional y equipo.
create table messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings on delete cascade,
  sender_id uuid not null references profiles,
  sender message_sender not null,
  text text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_booking_idx on messages (booking_id, created_at);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  text text not null,
  href text not null default '/',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);

create table favorites (
  user_id uuid not null references profiles on delete cascade,
  pro_id uuid not null references pros on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, pro_id)
);

-- Bitácora de acciones del equipo.
create table admin_log (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles,
  action text not null,
  target text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Funciones de apoyo ─────────────────────────

create function auth_role() returns app_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from profiles where id = auth.uid()), false)
$$;

create function current_pro_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from pros where profile_id = auth.uid()
$$;

-- Una profesional aparece en la vitrina si está verificada y no suspendida.
create function pro_is_listed(p pros) returns boolean
language sql immutable as $$
  select p.verification_status = 'verified' and p.suspended_at is null
$$;

-- Perfil automático al registrarse.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Nadie se cambia el rol a sí mismo (solo el equipo).
create function guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role <> old.role and not is_admin() then
    raise exception 'Solo el equipo puede cambiar roles';
  end if;
  return new;
end $$;

create trigger profiles_guard_role
  before update on profiles
  for each row execute function guard_profile_role();

-- La profesional no puede cambiar su verificación, comisión, reputación ni suspensión.
create function guard_pro_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_admin() then return new; end if;
  if new.verification_status is distinct from old.verification_status
     and not (old.verification_status in ('draft','rejected') and new.verification_status = 'in_review') then
    raise exception 'Solo el equipo cambia la verificación';
  end if;
  if new.commission_rate <> old.commission_rate
     or new.rating is distinct from old.rating
     or new.review_count <> old.review_count
     or new.suspended_at is distinct from old.suspended_at
     or new.profile_id <> old.profile_id then
    raise exception 'Campo administrado por el equipo';
  end if;
  return new;
end $$;

create trigger pros_guard_fields
  before update on pros
  for each row execute function guard_pro_fields();

-- Reputación: promedio de opiniones visibles.
create function refresh_pro_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare pid uuid := coalesce(new.pro_id, old.pro_id);
begin
  update pros set
    rating = (select round(avg(rating)::numeric, 1) from reviews where pro_id = pid and hidden_at is null),
    review_count = (select count(*) from reviews where pro_id = pid and hidden_at is null)
  where id = pid;
  return null;
end $$;

create trigger reviews_refresh_rating
  after insert or update or delete on reviews
  for each row execute function refresh_pro_rating();

-- ───────────────────────── Máquina de estados ─────────────────────────

create function booking_can_transition(f booking_status, t booking_status) returns boolean
language sql immutable as $$
  select case f
    when 'pending_payment' then t in ('confirmed','expired','cancelled')
    when 'confirmed'       then t in ('acknowledged','trial_pending','rejected','cancelled','disputed')
    when 'acknowledged'    then t in ('in_progress','cancelled','disputed')
    when 'trial_pending'   then t in ('acknowledged','cancelled','disputed')
    when 'in_progress'     then t in ('completed','disputed')
    when 'completed'       then t in ('disputed')
    when 'disputed'        then t in ('completed','cancelled')
    else false
  end
$$;

-- Cambia el estado validando quién lo pide. Toda escritura de estado pasa por aquí.
create function transition_booking(p_booking uuid, p_to booking_status, p_note text default null)
returns bookings
language plpgsql security definer set search_path = public as $$
declare
  b bookings;
  actor text;
  days_before int;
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

  -- Qué puede pedir cada uno.
  if actor = 'pro' and p_to not in ('acknowledged','trial_pending','rejected','in_progress','completed','cancelled') then
    raise exception 'La profesional no puede pasar a %', p_to;
  end if;
  if actor = 'client' and p_to not in ('cancelled','disputed') then
    raise exception 'El cliente no puede pasar a %', p_to;
  end if;
  if actor = 'pro' and p_to = 'acknowledged' and b.status = 'trial_pending' and b.trial_done_at is null then
    raise exception 'Falta registrar la prueba';
  end if;
  if actor = 'pro' and p_to = 'in_progress' and b.pro_arrived_at is null then
    raise exception 'Marca la llegada antes de comenzar';
  end if;

  -- Reembolso al cancelar: 100% si cancela la profesional o faltan más de 7 días; si no, se pierde el abono.
  if p_to = 'cancelled' then
    days_before := b.service_date - (now() at time zone 'America/Santiago')::date;
    b.cancelled_by := actor;
    b.refund_rate := case when actor in ('pro','admin') or days_before > 7 then 1 else 0 end;
    if actor = 'pro' then
      insert into pro_penalties (pro_id, kind, reason)
      values (b.pro_id, 'warning', 'Canceló la reserva ' || b.code);
    end if;
  end if;

  update bookings set
    status = p_to,
    cancelled_by = b.cancelled_by,
    refund_rate = b.refund_rate
  where id = b.id
  returning * into b;

  insert into notifications (user_id, text, href)
  select b.client_id, 'Tu reserva ' || b.code || ' cambió de estado', '/cuenta/reserva/' || b.id
  where actor <> 'client';
  insert into notifications (user_id, text, href)
  select p.profile_id, 'La reserva ' || b.code || ' cambió de estado', '/panel/reserva/' || b.id
  from pros p where p.id = b.pro_id and actor <> 'pro';

  if actor = 'admin' then
    insert into admin_log (actor_id, action, target, detail)
    values (auth.uid(), 'transition', b.code, jsonb_build_object('to', p_to, 'note', p_note));
  end if;

  return b;
end $$;

-- La profesional marca su llegada (el cliente lo ve en vivo).
create function mark_arrived(p_booking uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update bookings set pro_arrived_at = now()
  where id = p_booking and pro_id = current_pro_id() and status = 'acknowledged';
  if not found then raise exception 'No se puede marcar la llegada'; end if;
end $$;

-- La profesional agenda y registra la prueba de novia.
create function schedule_trial(p_booking uuid, p_date date) returns void
language plpgsql security definer set search_path = public as $$
begin
  update bookings set trial_date = p_date
  where id = p_booking and pro_id = current_pro_id() and status = 'trial_pending'
    and p_date < service_date;
  if not found then raise exception 'No se puede agendar la prueba'; end if;
end $$;

create function mark_trial_done(p_booking uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update bookings set trial_done_at = now()
  where id = p_booking and pro_id = current_pro_id() and status = 'trial_pending' and trial_date is not null;
  if not found then raise exception 'No se puede registrar la prueba'; end if;
end $$;

-- El cliente reporta un problema: la reserva queda en disputa.
create function report_incident(p_booking uuid, p_kind incident_kind, p_description text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from bookings where id = p_booking and client_id = auth.uid()) then
    raise exception 'Sin permiso sobre esta reserva';
  end if;
  insert into incidents (booking_id, kind, description, reported_by)
  values (p_booking, p_kind, p_description, auth.uid());
  perform transition_booking(p_booking, 'disputed');
end $$;

-- El cliente opina solo de reservas realizadas, una vez.
create function submit_review(p_booking uuid, p_rating int, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings;
begin
  select * into b from bookings where id = p_booking and client_id = auth.uid() and status = 'completed';
  if not found then raise exception 'Solo puedes opinar de reservas realizadas'; end if;
  insert into reviews (booking_id, pro_id, author_id, rating, comment)
  values (b.id, b.pro_id, auth.uid(), p_rating, coalesce(p_comment, ''));
end $$;

-- ───────────────────────── RLS ─────────────────────────

alter table profiles enable row level security;
alter table pros enable row level security;
alter table pro_bank_accounts enable row level security;
alter table pro_documents enable row level security;
alter table pro_services enable row level security;
alter table portfolio_photos enable row level security;
alter table pro_coverage enable row level security;
alter table pro_kit enable row level security;
alter table pro_availability enable row level security;
alter table pro_penalties enable row level security;
alter table venues enable row level security;
alter table events enable row level security;
alter table bookings enable row level security;
alter table incidents enable row level security;
alter table reviews enable row level security;
alter table questions enable row level security;
alter table messages enable row level security;
alter table notifications enable row level security;
alter table favorites enable row level security;
alter table admin_log enable row level security;

-- profiles
create policy "perfil propio o equipo" on profiles for select
  using (id = auth.uid() or is_admin());
create policy "editar perfil propio" on profiles for update
  using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());

-- pros: la vitrina es pública; la ficha propia y el equipo ven todo.
create policy "vitrina publica" on pros for select
  using (pro_is_listed(pros) or profile_id = auth.uid() or is_admin());
create policy "postularse" on pros for insert to authenticated
  with check (profile_id = auth.uid() and verification_status in ('draft','in_review'));
create policy "editar ficha propia" on pros for update
  using (profile_id = auth.uid() or is_admin()) with check (profile_id = auth.uid() or is_admin());

-- Tablas hijas de la ficha: lectura pública si la ficha está publicada, escritura de la dueña.
create policy "leer servicios" on pro_services for select
  using ((published and exists (select 1 from pros p where p.id = pro_id and pro_is_listed(p)))
         or pro_id = current_pro_id() or is_admin());
create policy "gestionar servicios" on pro_services for all
  using (pro_id = current_pro_id() or is_admin()) with check (pro_id = current_pro_id() or is_admin());

create policy "leer portafolio" on portfolio_photos for select
  using ((approved_at is not null and exists (select 1 from pros p where p.id = pro_id and pro_is_listed(p)))
         or pro_id = current_pro_id() or is_admin());
create policy "subir fotos" on portfolio_photos for insert
  with check (pro_id = current_pro_id() and approved_at is null);
create policy "borrar fotos propias" on portfolio_photos for delete
  using (pro_id = current_pro_id() or is_admin());
create policy "equipo aprueba fotos" on portfolio_photos for update
  using (is_admin()) with check (is_admin());

create policy "leer cobertura" on pro_coverage for select using (true);
create policy "gestionar cobertura" on pro_coverage for all
  using (pro_id = current_pro_id() or is_admin()) with check (pro_id = current_pro_id() or is_admin());

create policy "leer kit" on pro_kit for select using (true);
create policy "gestionar kit" on pro_kit for all
  using (pro_id = current_pro_id() or is_admin()) with check (pro_id = current_pro_id() or is_admin());

create policy "leer horario" on pro_availability for select using (true);
create policy "gestionar horario" on pro_availability for all
  using (pro_id = current_pro_id() or is_admin()) with check (pro_id = current_pro_id() or is_admin());

-- Datos privados de la profesional.
create policy "banco propio" on pro_bank_accounts for select
  using (pro_id = current_pro_id() or is_admin());
create policy "cargar banco" on pro_bank_accounts for insert
  with check (pro_id = current_pro_id() and approved_at is null);
create policy "editar banco" on pro_bank_accounts for update
  using (pro_id = current_pro_id() or is_admin())
  with check (is_admin() or (pro_id = current_pro_id() and approved_at is null));

create policy "documentos propios" on pro_documents for select
  using (pro_id = current_pro_id() or is_admin());
create policy "subir documentos" on pro_documents for insert
  with check (pro_id = current_pro_id() and status = 'pending');
create policy "equipo revisa documentos" on pro_documents for update
  using (is_admin()) with check (is_admin());

create policy "sanciones propias" on pro_penalties for select
  using (pro_id = current_pro_id() or is_admin());
create policy "equipo sanciona" on pro_penalties for insert with check (is_admin());

-- Recintos: públicos; los edita el equipo.
create policy "leer recintos" on venues for select using (true);
create policy "equipo edita recintos" on venues for all using (is_admin()) with check (is_admin());

-- Eventos y reservas: solo lectura para las partes. Se escriben con funciones.
create policy "eventos propios" on events for select
  using (client_id = auth.uid() or is_admin()
         or exists (select 1 from bookings b where b.event_id = id and b.pro_id = current_pro_id()));

create policy "reservas de las partes" on bookings for select
  using (client_id = auth.uid() or pro_id = current_pro_id() or is_admin());

create policy "incidentes de las partes" on incidents for select
  using (is_admin() or exists (select 1 from bookings b where b.id = booking_id
         and (b.client_id = auth.uid() or b.pro_id = current_pro_id())));
create policy "equipo resuelve" on incidents for update using (is_admin()) with check (is_admin());

-- Opiniones: públicas salvo ocultas; la profesional solo puede reportar.
create policy "leer opiniones" on reviews for select
  using (hidden_at is null or author_id = auth.uid() or pro_id = current_pro_id() or is_admin());
create policy "equipo modera" on reviews for update using (is_admin()) with check (is_admin());

-- Preguntas: públicas; cualquiera con sesión pregunta; responde la profesional.
create policy "leer preguntas" on questions for select using (true);
create policy "preguntar" on questions for insert to authenticated
  with check (author_id = auth.uid() and answer is null);
create policy "responder" on questions for update
  using (pro_id = current_pro_id() or is_admin()) with check (pro_id = current_pro_id() or is_admin());

-- Chat: solo las partes de la reserva.
create policy "leer chat" on messages for select
  using (is_admin() or exists (select 1 from bookings b where b.id = booking_id
         and (b.client_id = auth.uid() or b.pro_id = current_pro_id())));
create policy "escribir chat" on messages for insert
  with check (sender_id = auth.uid() and (
    (sender = 'team' and is_admin())
    or (sender = 'client' and exists (select 1 from bookings b where b.id = booking_id and b.client_id = auth.uid()))
    or (sender = 'pro' and exists (select 1 from bookings b where b.id = booking_id and b.pro_id = current_pro_id()))
  ));

create policy "mis avisos" on notifications for select using (user_id = auth.uid());
create policy "marcar leido" on notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "mis favoritos" on favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "equipo lee bitacora" on admin_log for select using (is_admin());

-- Reportar una opinión (la profesional no puede editarla de otra forma).
create function report_review(p_review uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update reviews set reported_at = now() where id = p_review and pro_id = current_pro_id();
  if not found then raise exception 'No se puede reportar esta opinión'; end if;
end $$;

-- ───────────────────────── Permisos de funciones ─────────────────────────

revoke execute on all functions in schema public from public, anon;
grant execute on function auth_role(), is_admin(), current_pro_id(), pro_is_listed(pros),
  booking_can_transition(booking_status, booking_status) to anon, authenticated;
grant execute on function transition_booking(uuid, booking_status, text), mark_arrived(uuid),
  schedule_trial(uuid, date), mark_trial_done(uuid), report_incident(uuid, incident_kind, text),
  submit_review(uuid, int, text), report_review(uuid) to authenticated;

-- ───────────────────────── Storage ─────────────────────────

insert into storage.buckets (id, name, public) values
  ('portfolio', 'portfolio', true),
  ('documents', 'documents', false)
on conflict (id) do nothing;

create policy "subir al portafolio propio" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = current_pro_id()::text);
create policy "borrar del portafolio propio" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = current_pro_id()::text);
create policy "subir documentos propios" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = current_pro_id()::text);
create policy "leer documentos propios o equipo" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = current_pro_id()::text or is_admin()));
