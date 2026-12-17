-- Glamtopía — esquema inicial (BORRADOR, no aplicado).
--
-- Sigue las reglas de Eatopía: RLS en todas las tablas, `bookings` y
-- `quotes` solo se escriben por funciones SECURITY DEFINER, CLP en enteros,
-- reparto congelado en la reserva. Las listas cerradas replican
-- src/lib/domain/catalog.ts y deben compararse en una prueba de paridad.

create type app_role as enum ('client', 'pro', 'admin');
create type verification_status as enum ('draft', 'in_review', 'verified', 'rejected');
create type venue_type as enum ('home', 'hotel', 'event_center', 'office');
create type booking_status as enum (
  'pending_payment', 'expired', 'confirmed', 'acknowledged', 'trial_pending',
  'rejected', 'in_progress', 'completed', 'cancelled', 'disputed'
);
create type incident_kind as enum ('allergic_reaction', 'late_arrival', 'no_show', 'result_not_as_agreed', 'damage');

create table profiles (
  id uuid primary key references auth.users on delete restrict,
  role app_role not null default 'client',
  full_name text not null,
  phone text,
  created_at timestamptz not null default now()
);

-- La profesional (antes "chefs").
create table pros (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references profiles,
  slug text not null unique,
  display_name text not null,
  headline text not null default '',
  bio text not null default '',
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
  suspended_at timestamptz,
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
  storage_path text not null,          -- bucket público 'portfolio', <pro_id>/<uuid>.jpg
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

create table pro_availability (
  pro_id uuid not null references pros on delete cascade,
  weekday int not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time),
  primary key (pro_id, weekday, start_time)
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

create table bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  pro_id uuid not null references pros on delete restrict,
  client_id uuid not null references profiles on delete restrict,
  status booking_status not null default 'pending_payment',
  venue_type venue_type not null,
  venue_id uuid references venues,
  commune text not null,
  service_date date not null,
  arrival_at timestamptz not null,     -- llegada y montaje
  starts_at timestamptz not null,
  ready_by timestamptz not null,       -- "todas listas a las"
  participants jsonb not null,         -- [{label, services[], hair_length}]
  schedule jsonb not null,             -- carriles calculados al reservar (congelados)
  access jsonb not null,               -- recinto, habitación, contacto, indicaciones (nunca en URL)
  beauty_notes text not null default '', -- alergias, piel; solo la profesional asignada
  -- Dinero, congelado al reservar (CLP enteros, IVA incluido):
  services_clp int not null,
  travel_fee_clp int not null default 0,
  kit_clp int not null default 0,
  trial_clp int not null default 0,
  early_surcharge_clp int not null default 0,
  total_clp int not null,
  net_total_clp int not null,
  commission_rate int not null,
  commission_clp int not null,
  pro_payout_clp int not null,
  deposit_clp int not null,
  balance_paid_at timestamptz,
  trial_date date,
  trial_done_at timestamptz,
  ack_deadline timestamptz not null,
  pro_arrived_at timestamptz,
  refund_rate numeric(3,2),
  cancelled_by text check (cancelled_by in ('client','pro','admin')),
  created_at timestamptz not null default now(),
  check (total_clp = services_clp + travel_fee_clp + kit_clp + trial_clp + early_surcharge_clp),
  check (pro_payout_clp = net_total_clp - commission_clp)
);

-- Una profesional no puede tener dos eventos que se topen (con 60 min de traslado).
-- (requiere btree_gist) exclude using gist (pro_id with =, tstzrange(arrival_at - interval '60 min', ready_by + interval '60 min') with &&)
--   where (status in ('pending_payment','confirmed','acknowledged','trial_pending','in_progress'));

create table incidents (
  booking_id uuid primary key references bookings on delete restrict,
  kind incident_kind not null,
  description text not null,
  reported_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolution text
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings,
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  photo_path text,                       -- con consentimiento de quien aparece
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;
alter table pros enable row level security;
alter table pro_services enable row level security;
alter table portfolio_photos enable row level security;
alter table pro_coverage enable row level security;
alter table pro_kit enable row level security;
alter table pro_availability enable row level security;
alter table venues enable row level security;
alter table bookings enable row level security;
alter table incidents enable row level security;
alter table reviews enable row level security;

-- Las políticas y las funciones (search_pros, create_quote, claim_quote,
-- pro_acknowledge_booking, mark_trial_done, …) siguen el patrón de Eatopía:
-- auth_role(), is_admin()/admin_can(), current_pro_id(), SECURITY DEFINER y
-- grant execute explícito.
