'use client';

/**
 * Estado de la app, leído desde Supabase.
 *
 * Las pantallas usan la misma forma de datos que en la demo (`Pro`, `Booking`…);
 * aquí se traducen las filas de la base a esos tipos. Cada acción escribe en la
 * base (las que mueven dinero o estados pasan por funciones SECURITY DEFINER que
 * validan quién las hace) y luego se vuelve a leer.
 *
 * Solo "Mi evento" (el carrito antes de pagar) vive en el navegador.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { SERVICE_CATEGORIES, categoryLabel, type ServiceCategoryId } from './domain/catalog';
import { pruneAssignments, type Assignments, type EventPart } from './domain/event';
import type {
  AppNotification, Booking, EventQuery, IncidentKind, Message, Pro, ProService, Question, Review, Role, Venue, VenueAccess,
} from './domain/types';
import { createClient } from './supabase/client';

const CART_KEY = 'glamtopia-cart-v1';

interface State {
  role: Role;
  signedIn: boolean;
  userId: string | null;
  userName: string;
  email: string;
  currentProId: string;
  pros: Pro[];
  bookings: Booking[];
  /** Agenda de todas las profesionales (sin datos personales), para no reservar encima. */
  calendar: Booking[];
  reviews: Review[];
  venues: Venue[];
  questions: Question[];
  messages: Message[];
  notifications: AppNotification[];
  favorites: string[];
  draft: EventQuery | null;
  assignments: Assignments;
  adminLog: { at: string; text: string }[];
  error: string | null;
  /** La base ya tiene la columna de fichas completas (migración 0006). */
  serviceDetails: boolean;
}

const EMPTY: State = {
  role: 'client', signedIn: false, userId: null, userName: '', email: '', currentProId: '',
  pros: [], bookings: [], calendar: [], reviews: [], venues: [], questions: [], messages: [], notifications: [],
  favorites: [], draft: null, assignments: {}, adminLog: [], error: null, serviceDetails: false,
};

// ───────────────────────── Filas → tipos de la app ─────────────────────────

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function byPro(rows: Row[] | null): Map<string, Row[]> {
  const m = new Map<string, Row[]>();
  for (const r of rows ?? []) m.set(r.pro_id, [...(m.get(r.pro_id) ?? []), r]);
  return m;
}

const hour = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return (h ?? 0) + ((m ?? 0) >= 59 ? 1 : (m ?? 0) / 60);
};

function photoUrl(sb: SupabaseClient, path: string): string {
  if (path.startsWith('/') || path.startsWith('http')) return path;
  return sb.storage.from('portfolio').getPublicUrl(path).data.publicUrl;
}

function toPro(sb: SupabaseClient, r: Row, rel: Record<string, Map<string, Row[]>>): Pro {
  const get = (k: string) => rel[k]!.get(r.id) ?? [];
  const bank = get('bank')[0];
  const weeklyHours: Pro['weeklyHours'] = { 0: null, 1: null, 2: null, 3: null, 4: null, 5: null, 6: null };
  for (const a of get('availability')) weeklyHours[a.weekday] = [hour(a.start_time), hour(a.end_time)];
  return {
    id: r.id,
    slug: r.slug,
    name: r.display_name,
    // Con una cuenta de prueba enlazada alguien puede confirmar: recibe reservas.
    isSample: !!r.is_sample && !r.profile_id,
    headline: r.headline,
    bio: r.bio,
    homeCommune: r.home_commune,
    yearsExperience: r.years_experience,
    specialties: r.specialties ?? [],
    brands: r.brands ?? [],
    verification: r.verification_status,
    documents: get('documents').map((d) => ({ id: d.id, label: d.label, status: d.status })),
    services: get('services').map((s) => ({
      id: s.id, category: s.category, name: s.name, pricePerPersonClp: s.price_per_person_clp, minutes: s.minutes, includes: s.includes, published: s.published, details: s.details ?? undefined,
    })),
    portfolio: get('photos').map((f) => ({ id: f.id, caption: f.caption, category: f.category, src: photoUrl(sb, f.storage_path), approved: !!f.approved_at })),
    coverage: Object.fromEntries(get('coverage').map((c) => [c.commune, c.travel_fee_clp])),
    venueTypes: r.venue_types ?? [],
    teamSize: r.team_size,
    maxPeople: r.max_people,
    kit: Object.fromEntries(get('kit').map((k) => [k.need, k.price_clp])),
    weeklyHours,
    minNoticeHours: r.min_notice_hours,
    earlyStartSurchargePct: r.early_start_surcharge_pct,
    trial: { offered: r.trial_offered, priceClp: r.trial_price_clp, requiredForBridal: r.trial_required_for_bridal },
    commissionRate: r.commission_rate,
    rating: r.rating === null ? null : Number(r.rating),
    reviewCount: r.review_count,
    penalties: get('penalties').map((p) => ({ id: p.id, date: String(p.created_at).slice(0, 10), reason: p.reason, kind: p.kind })),
    suspended: !!r.suspended_at,
    phone: r.phone ?? '',
    blockedDates: r.blocked_dates ?? [],
    bank: bank ? { holder: bank.holder, bank: bank.bank, account: bank.account, status: bank.approved_at ? 'approved' : 'pending' } : null,
    acceptedTermsAt: r.accepted_terms_at ? String(r.accepted_terms_at).slice(0, 10) : null,
  };
}

/** La base guarda "Novia: makeup_bridal"; en pantalla va el nombre del servicio. */
function lineLabel(label: string): string {
  const i = label.lastIndexOf(': ');
  if (i < 0) return label;
  const cat = label.slice(i + 2);
  return SERVICE_CATEGORIES.some((c) => c.id === cat) ? `${label.slice(0, i)}: ${categoryLabel(cat as ServiceCategoryId)}` : label;
}

function toBooking(r: Row, incident: Row | undefined): Booking {
  return {
    id: r.id,
    eventId: r.event_id,
    code: r.code,
    proId: r.pro_id,
    clientId: r.client_id,
    clientName: r.client_name,
    status: r.status,
    query: r.query,
    access: r.access,
    beautyNotes: r.beauty_notes,
    price: {
      lines: (r.price_lines ?? []).map((l: Row) => ({ label: lineLabel(l.label), amountClp: l.amountClp })),
      servicesClp: r.services_clp,
      travelClp: r.travel_fee_clp,
      kitClp: r.kit_clp,
      trialClp: r.trial_clp,
      earlySurchargeClp: r.early_surcharge_clp,
      totalClp: r.total_clp,
      netClp: r.net_total_clp,
      commissionClp: r.commission_clp,
      proPayoutClp: r.pro_payout_clp,
      depositClp: r.deposit_clp,
      balanceClp: r.total_clp - r.deposit_clp,
    },
    commissionRate: r.commission_rate,
    arrivalMin: r.arrival_min,
    startMin: r.start_min,
    endMin: r.end_min,
    lanes: r.schedule ?? [],
    createdAt: r.created_at,
    ackDeadline: String(r.ack_deadline).slice(0, 10),
    depositPaid: !!r.deposit_paid_at,
    balancePaid: !!r.balance_paid_at,
    trialDate: r.trial_date,
    trialDone: !!r.trial_done_at,
    proArrivedAt: r.pro_arrived_at,
    refundRate: r.refund_rate === null ? null : Number(r.refund_rate),
    cancelledBy: r.cancelled_by,
    incident: incident
      ? { kind: incident.kind, description: incident.description, reportedAt: incident.reported_at, resolved: !!incident.resolved_at, resolution: incident.resolution }
      : null,
  };
}

/** Lo mínimo de una reserva ajena para detectar choques de agenda. */
function toCalendarEntry(r: Row, i: number): Booking {
  return {
    id: `cal-${i}`, proId: r.pro_id, status: r.status, query: { date: r.service_date }, arrivalMin: r.arrival_min, endMin: r.end_min,
  } as unknown as Booking;
}

// ───────────────────────── Carga ─────────────────────────

async function loadAll(sb: SupabaseClient, user: User | null, prev: State): Promise<Partial<State>> {
  const profile = user ? (await sb.from('profiles').select('*').eq('id', user.id).maybeSingle()).data : null;
  const role: Role = (profile?.role as Role) ?? 'client';

  const [pros, services, photos, coverage, kit, availability, documents, penalties, bank, venues, questions, reviews, calendar] = await Promise.all([
    sb.from('pros').select('*').order('created_at'),
    sb.from('pro_services').select('*'),
    sb.from('portfolio_photos').select('*').order('created_at'),
    sb.from('pro_coverage').select('*'),
    sb.from('pro_kit').select('*'),
    sb.from('pro_availability').select('*'),
    sb.from('pro_documents').select('*').order('created_at'),
    sb.from('pro_penalties').select('*').order('created_at'),
    sb.from('pro_bank_accounts').select('*'),
    sb.from('venues').select('*').order('name'),
    sb.from('questions').select('*').order('created_at', { ascending: false }),
    sb.from('reviews').select('*').order('created_at', { ascending: false }),
    sb.rpc('pro_calendar'),
  ]);
  const firstError = [pros, services, photos, coverage, venues, questions, reviews, calendar].find((x) => x.error)?.error;
  if (firstError) throw firstError;

  const rel = {
    services: byPro(services.data), photos: byPro(photos.data), coverage: byPro(coverage.data), kit: byPro(kit.data),
    availability: byPro(availability.data), documents: byPro(documents.data), penalties: byPro(penalties.data), bank: byPro(bank.data),
  };
  const proList = (pros.data ?? []).map((r) => toPro(sb, r, rel));
  const own = user ? (pros.data ?? []).find((r) => r.profile_id === user.id)?.id : undefined;

  const mine: Partial<State> = { bookings: [], messages: [], notifications: [], favorites: [], adminLog: [] };
  if (user) {
    const [bookings, incidents, messages, notifications, favorites, log] = await Promise.all([
      sb.from('bookings').select('*').order('service_date'),
      sb.from('incidents').select('*'),
      sb.from('messages').select('*').order('created_at'),
      sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(80),
      sb.from('favorites').select('pro_id'),
      role === 'admin' ? sb.from('admin_log').select('*').order('created_at', { ascending: false }).limit(60) : Promise.resolve({ data: [] as Row[] }),
    ]);
    const inc = new Map((incidents.data ?? []).map((i) => [i.booking_id, i]));
    const proId = own ?? prev.currentProId;
    mine.bookings = (bookings.data ?? []).map((b) => toBooking(b, inc.get(b.id)));
    mine.messages = (messages.data ?? []).map((m) => ({ id: m.id, bookingId: m.booking_id, from: m.sender, text: m.text, at: m.created_at }));
    mine.notifications = (notifications.data ?? []).map((n) => ({ id: n.id, to: role, proId, text: n.text, href: n.href, at: n.created_at, read: !!n.read_at }));
    mine.favorites = (favorites.data ?? []).map((f) => f.pro_id);
    mine.adminLog = (log.data ?? []).map((l: Row) => ({ at: l.created_at, text: `${l.action}: ${l.target}` }));
  }

  const keepAdminView = role === 'admin' && proList.some((p) => p.id === prev.currentProId);
  return {
    role,
    signedIn: !!user,
    userId: user?.id ?? null,
    userName: profile?.full_name ?? '',
    email: user?.email ?? '',
    currentProId: own ?? (keepAdminView ? prev.currentProId : role === 'admin' ? (proList[0]?.id ?? '') : ''),
    pros: proList,
    serviceDetails: (services.data ?? []).some((s) => 'details' in s),
    calendar: (calendar.data ?? []).map(toCalendarEntry),
    venues: (venues.data ?? []).map((v) => ({
      id: v.id, name: v.name, type: v.type, commune: v.commune, accessRules: v.access_rules, earliestAccess: v.earliest_access ? String(v.earliest_access).slice(0, 5) : '', partner: v.partner,
    })),
    questions: (questions.data ?? []).map((q) => ({
      id: q.id, proId: q.pro_id, author: q.author_name, text: q.text, answer: q.answer, createdAt: String(q.created_at).slice(0, 10), answeredAt: q.answered_at ? String(q.answered_at).slice(0, 10) : null,
    })),
    reviews: (reviews.data ?? []).map((r) => ({
      id: r.id, bookingId: r.booking_id, proId: r.pro_id, author: r.author_name, rating: r.rating, comment: r.comment,
      withPhoto: !!r.photo_path, hidden: !!r.hidden_at, reported: !!r.reported_at, createdAt: String(r.created_at).slice(0, 10),
    })),
    ...mine,
  };
}

// ───────────────────────── Guardar la ficha de la profesional ─────────────────────────

const pad = (n: number) => (n >= 24 ? '23:59' : `${String(Math.floor(n)).padStart(2, '0')}:${String(Math.round((n % 1) * 60)).padStart(2, '0')}`);

function serviceRow(proId: string, s: ProService, withDetails: boolean): Row {
  return {
    pro_id: proId, category: s.category, name: s.name.slice(0, 40), price_per_person_clp: s.pricePerPersonClp, minutes: s.minutes, includes: s.includes, published: s.published,
    ...(withDetails && { details: s.details ?? {} }),
  };
}

async function savePro(sb: SupabaseClient, before: Pro, pro: Pro, keys: Set<keyof Pro>): Promise<void> {
  const id = pro.id;
  const check = (r: { error: unknown }) => {
    if (r.error) throw r.error;
  };
  const row: Row = {};
  const scalar: [keyof Pro, string, unknown][] = [
    ['name', 'display_name', pro.name], ['headline', 'headline', pro.headline], ['bio', 'bio', pro.bio], ['homeCommune', 'home_commune', pro.homeCommune],
    ['yearsExperience', 'years_experience', pro.yearsExperience], ['specialties', 'specialties', pro.specialties], ['brands', 'brands', pro.brands],
    ['venueTypes', 'venue_types', pro.venueTypes], ['teamSize', 'team_size', pro.teamSize], ['maxPeople', 'max_people', pro.maxPeople],
    ['minNoticeHours', 'min_notice_hours', pro.minNoticeHours], ['earlyStartSurchargePct', 'early_start_surcharge_pct', pro.earlyStartSurchargePct],
    ['commissionRate', 'commission_rate', pro.commissionRate], ['blockedDates', 'blocked_dates', pro.blockedDates], ['phone', 'phone', pro.phone],
  ];
  for (const [k, col, v] of scalar) if (keys.has(k)) row[col] = v;
  if (keys.has('trial')) Object.assign(row, { trial_offered: pro.trial.offered, trial_price_clp: pro.trial.priceClp, trial_required_for_bridal: pro.trial.requiredForBridal });
  if (Object.keys(row).length) check(await sb.from('pros').update(row).eq('id', id));

  if (keys.has('services')) {
    const rows = pro.services.map((s) => serviceRow(id, s, false));
    if (rows.length) check(await sb.from('pro_services').upsert(rows, { onConflict: 'pro_id,category' }));
    const gone = before.services.filter((s) => !pro.services.some((x) => x.category === s.category)).map((s) => s.category);
    if (gone.length) check(await sb.from('pro_services').delete().eq('pro_id', id).in('category', gone));
  }
  if (keys.has('coverage')) {
    check(await sb.from('pro_coverage').delete().eq('pro_id', id));
    const rows = Object.entries(pro.coverage).map(([commune, fee]) => ({ pro_id: id, commune, travel_fee_clp: fee ?? 0 }));
    if (rows.length) check(await sb.from('pro_coverage').insert(rows));
  }
  if (keys.has('kit')) {
    check(await sb.from('pro_kit').delete().eq('pro_id', id));
    const rows = Object.entries(pro.kit).map(([need, price]) => ({ pro_id: id, need, price_clp: price ?? 0 }));
    if (rows.length) check(await sb.from('pro_kit').insert(rows));
  }
  if (keys.has('weeklyHours')) {
    check(await sb.from('pro_availability').delete().eq('pro_id', id));
    const rows = Object.entries(pro.weeklyHours).flatMap(([wd, h]) => (h ? [{ pro_id: id, weekday: Number(wd), start_time: pad(h[0]), end_time: pad(h[1]) }] : []));
    if (rows.length) check(await sb.from('pro_availability').insert(rows));
  }
  if (keys.has('bank') && pro.bank) {
    if (pro.bank.status === 'approved' && before.bank?.status !== 'approved') {
      check(await sb.from('pro_bank_accounts').update({ approved_at: new Date().toISOString() }).eq('pro_id', id));
    } else {
      check(await sb.from('pro_bank_accounts').upsert({ pro_id: id, holder: pro.bank.holder, bank: pro.bank.bank, account: pro.bank.account, approved_at: null }));
    }
  }
  if (keys.has('portfolio')) {
    const gone = before.portfolio.filter((f) => !pro.portfolio.some((x) => x.id === f.id)).map((f) => f.id);
    if (gone.length) check(await sb.from('portfolio_photos').delete().in('id', gone));
  }
}

// ───────────────────────── Store ─────────────────────────

function useStoreImpl() {
  const sb = useMemo(() => createClient(), []);
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const fail = useCallback((e: unknown) => {
    const msg = e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : 'Algo salió mal. Intenta de nuevo.';
    setState((s) => ({ ...s, error: msg }));
  }, []);

  const reload = useCallback(async () => {
    try {
      const { data } = await sb.auth.getUser();
      const next = await loadAll(sb, data.user, stateRef.current);
      setState((s) => ({ ...s, ...next }));
    } catch (e) {
      fail(e);
    } finally {
      setReady(true);
    }
  }, [sb, fail]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) {
        const cart = JSON.parse(raw) as Pick<State, 'draft' | 'assignments'>;
        setState((s) => ({ ...s, draft: cart.draft ?? null, assignments: cart.assignments ?? {} }));
      }
    } catch {
      // Carrito ilegible: se parte de cero.
    }
    void reload();
    const { data } = sb.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') void reload();
    });
    return () => data.subscription.unsubscribe();
  }, [sb, reload]);

  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify({ draft: state.draft, assignments: state.assignments }));
  }, [state.draft, state.assignments, ready]);

  /** Ejecuta una escritura y vuelve a leer. Los errores se muestran en el aviso del encabezado. */
  const run = useCallback(
    async (fn: () => PromiseLike<{ error: unknown }> | Promise<void>): Promise<boolean> => {
      try {
        const r = await fn();
        if (r && typeof r === 'object' && 'error' in r && r.error) throw r.error;
        await reload();
        return true;
      } catch (e) {
        fail(e);
        return false;
      }
    },
    [reload, fail],
  );

  const needUser = useCallback(() => {
    if (stateRef.current.userId) return stateRef.current.userId;
    setState((s) => ({ ...s, error: 'Ingresa a tu cuenta para hacer esto.' }));
    return null;
  }, []);

  const rpc = useCallback((name: string, args: Record<string, unknown>) => run(() => sb.rpc(name, args)), [run, sb]);

  // Cambios a la ficha: se ven al instante y se guardan 0,7 s después del último cambio.
  const pending = useRef(new Map<string, { before: Pro; keys: Set<keyof Pro>; timer: ReturnType<typeof setTimeout> }>());

  const actions = useMemo(
    () => ({
      reload,
      clearError: () => setState((s) => ({ ...s, error: null })),
      signOut: async () => {
        await sb.auth.signOut();
        await reload();
      },
      setCurrentPro: (id: string) => setState((s) => ({ ...s, currentProId: id })),

      // Mi evento (carrito, en el navegador)
      setDraft: (draft: EventQuery) => setState((s) => ({ ...s, draft, assignments: pruneAssignments(draft, s.assignments) })),
      assign: (keys: string[], proId: string) =>
        setState((s) => ({ ...s, assignments: { ...s.assignments, ...Object.fromEntries(keys.map((k) => [k, proId])) } })),
      unassignPro: (proId: string) =>
        setState((s) => ({ ...s, assignments: Object.fromEntries(Object.entries(s.assignments).filter(([, p]) => p !== proId)) })),
      clearEvent: () => setState((s) => ({ ...s, draft: null, assignments: {} })),
      toggleFavorite: (proId: string) => {
        const me = needUser();
        if (!me) return;
        const on = stateRef.current.favorites.includes(proId);
        setState((s) => ({ ...s, favorites: on ? s.favorites.filter((x) => x !== proId) : [...s.favorites, proId] }));
        void run(() => (on ? sb.from('favorites').delete().eq('user_id', me).eq('pro_id', proId) : sb.from('favorites').insert({ user_id: me, pro_id: proId })));
      },

      /** Crea el evento y una reserva por profesional. El precio lo calcula la base. Devuelve el id del evento o null. */
      async checkout(parts: EventPart[], access: VenueAccess, beautyNotes: string, payFull: boolean): Promise<string | null> {
        const draft = stateRef.current.draft;
        if (!needUser() || !draft) return null;
        const payload = parts.flatMap((p) =>
          p.result.ok
            ? [{ pro_id: p.pro.id, query: p.query, arrival_min: p.result.match.plan.arrivalMin, start_min: p.result.match.plan.startMin, end_min: p.result.match.plan.endMin, lanes: p.result.match.plan.lanes }]
            : [],
        );
        const { data, error } = await sb.rpc('create_event', { p_query: draft, p_parts: payload, p_access: access, p_notes: beautyNotes, p_pay_full: payFull });
        if (error) {
          fail(error);
          return null;
        }
        setState((s) => ({ ...s, draft: null, assignments: {} }));
        await reload();
        return data as string;
      },

      // Preguntas y mensajes
      ask: (proId: string, text: string) => {
        const me = needUser();
        if (me) void run(() => sb.from('questions').insert({ pro_id: proId, author_id: me, text }));
      },
      answer: (questionId: string, text: string) => void run(() => sb.from('questions').update({ answer: text }).eq('id', questionId)),
      sendMessage: (bookingId: string, from: Message['from'], text: string) => {
        const me = needUser();
        if (me) void run(() => sb.from('messages').insert({ booking_id: bookingId, sender_id: me, sender: from, text }));
      },
      markRead: () => {
        const me = stateRef.current.userId;
        if (!me || !stateRef.current.notifications.some((n) => !n.read)) return;
        void run(() => sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', me).is('read_at', null));
      },

      // Profesional
      /** Crea la ficha, sube fotos y documentos. Devuelve true si todo salió bien. */
      async registerPro(pro: Pro, photos: File[], docs: { label: string; file: File }[], hygiene: string): Promise<boolean> {
        const me = needUser();
        if (!me) return false;
        try {
          const slugBase = pro.slug || 'profesional';
          const { data: created, error } = await sb
            .from('pros')
            .insert({
              profile_id: me, slug: `${slugBase}-${Math.random().toString(36).slice(2, 6)}`, display_name: pro.name, headline: pro.headline, bio: pro.bio,
              home_commune: pro.homeCommune, years_experience: pro.yearsExperience, verification_status: 'in_review', venue_types: pro.venueTypes,
              team_size: pro.teamSize, max_people: pro.maxPeople, commission_rate: pro.commissionRate, phone: pro.phone, hygiene_notes: hygiene,
              accepted_terms_at: new Date().toISOString(),
            })
            .select('id')
            .single();
          if (error) throw error;
          const id = created.id as string;
          const full: Pro = { ...pro, id };
          await savePro(sb, { ...full, services: [], portfolio: [], bank: null }, full, new Set(['services', 'coverage', 'kit', 'weeklyHours', 'bank'] as (keyof Pro)[]));

          const category = pro.services[0]?.category ?? 'makeup_social';
          for (const file of photos) {
            const path = `${id}/${crypto.randomUUID()}.${file.name.split('.').pop()?.toLowerCase() || 'jpg'}`;
            const up = await sb.storage.from('portfolio').upload(path, file, { contentType: file.type });
            if (up.error) throw up.error;
            const ins = await sb.from('portfolio_photos').insert({ pro_id: id, storage_path: path, caption: 'Foto enviada al postular', category });
            if (ins.error) throw ins.error;
          }
          for (const d of docs) {
            const path = `${id}/${crypto.randomUUID()}-${d.file.name.replace(/[^\w.-]+/g, '_')}`;
            const up = await sb.storage.from('documents').upload(path, d.file, { contentType: d.file.type });
            if (up.error) throw up.error;
            const ins = await sb.from('pro_documents').insert({ pro_id: id, label: d.label, storage_path: path });
            if (ins.error) throw ins.error;
          }
          await reload();
          return true;
        } catch (e) {
          fail(e);
          await reload();
          return false;
        }
      },
      /** Devuelve el id de la foto, o null si falló. */
      async uploadPhoto(proId: string, file: File, caption: string, category?: ServiceCategoryId): Promise<string | null> {
        const pro = stateRef.current.pros.find((p) => p.id === proId);
        const path = `${proId}/${crypto.randomUUID()}.${file.name.split('.').pop()?.toLowerCase() || 'jpg'}`;
        let id: string | null = null;
        await run(async () => {
          const up = await sb.storage.from('portfolio').upload(path, file, { contentType: file.type });
          if (up.error) throw up.error;
          const ins = await sb.from('portfolio_photos').insert({ pro_id: proId, storage_path: path, caption, category: category ?? pro?.services[0]?.category ?? 'makeup_social' }).select('id').single();
          if (ins.error) throw ins.error;
          id = ins.data.id as string;
        });
        return id;
      },
      acknowledge: (id: string) => void rpc('pro_acknowledge', { p_booking: id }),
      reject: (id: string) => void rpc('transition_booking', { p_booking: id, p_to: 'rejected' }),
      scheduleTrial: (id: string, date: string) => void rpc('schedule_trial', { p_booking: id, p_date: date }),
      trialDone: (id: string) => void rpc('mark_trial_done', { p_booking: id }),
      arrived: (id: string) => void rpc('mark_arrived', { p_booking: id }),
      updatePro: (id: string, patch: Partial<Pro>) => {
        const before = stateRef.current.pros.find((p) => p.id === id);
        if (!before) return;
        setState((s) => ({ ...s, pros: s.pros.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
        const entry = pending.current.get(id) ?? { before, keys: new Set<keyof Pro>(), timer: setTimeout(() => {}, 0) };
        clearTimeout(entry.timer);
        for (const k of Object.keys(patch)) entry.keys.add(k as keyof Pro);
        entry.timer = setTimeout(() => {
          pending.current.delete(id);
          const now = stateRef.current.pros.find((p) => p.id === id);
          if (now) void run(() => savePro(sb, entry.before, now, entry.keys));
        }, 700);
        pending.current.set(id, entry);
      },
      saveService: (proId: string, s: ProService): Promise<boolean> =>
        run(() => sb.from('pro_services').upsert(serviceRow(proId, s, stateRef.current.serviceDetails), { onConflict: 'pro_id,category' })),
      removeService: (proId: string, category: ServiceCategoryId): Promise<boolean> =>
        run(() => sb.from('pro_services').delete().eq('pro_id', proId).eq('category', category)),
      reportReview: (id: string) => void rpc('report_review', { p_review: id }),

      // Cliente
      payBalance: (id: string) => void rpc('pay_balance', { p_booking: id }),
      confirmStart: (id: string) => void rpc('transition_booking', { p_booking: id, p_to: 'in_progress' }),
      complete: (id: string) => void rpc('transition_booking', { p_booking: id, p_to: 'completed' }),
      cancelByClient: (id: string) => void rpc('transition_booking', { p_booking: id, p_to: 'cancelled' }),
      reportIncident: (id: string, kind: IncidentKind, description: string) => void rpc('report_incident', { p_booking: id, p_kind: kind, p_description: description }),
      review: (bookingId: string, rating: number, comment: string) => void rpc('submit_review', { p_booking: bookingId, p_rating: rating, p_comment: comment }),

      // Equipo
      verifyPro: (id: string, approve: boolean) => void rpc('admin_verify_pro', { p_pro: id, p_approve: approve }),
      approvePhoto: (_proId: string, photoId: string, approve: boolean) =>
        void run(() =>
          approve
            ? sb.from('portfolio_photos').update({ approved_at: new Date().toISOString(), approved_by: stateRef.current.userId }).eq('id', photoId)
            : sb.from('portfolio_photos').delete().eq('id', photoId),
        ),
      setSuspended: (id: string, suspended: boolean) => void rpc('admin_set_suspended', { p_pro: id, p_suspended: suspended }),
      resolveIncident: (id: string, resolution: string, refund: number) => void rpc('admin_resolve_incident', { p_booking: id, p_resolution: resolution, p_refund: refund }),
      hideReview: (id: string) => {
        const r = stateRef.current.reviews.find((x) => x.id === id);
        void run(() => sb.from('reviews').update({ hidden_at: r?.hidden ? null : new Date().toISOString(), reported_at: null }).eq('id', id));
      },
      togglePartner: (id: string) => {
        const v = stateRef.current.venues.find((x) => x.id === id);
        void run(() => sb.from('venues').update({ partner: !v?.partner }).eq('id', id));
      },
      /** URL temporal (5 min) para que el equipo vea un documento privado. */
      async documentUrl(docId: string): Promise<string | null> {
        const { data } = await sb.from('pro_documents').select('storage_path').eq('id', docId).maybeSingle();
        if (!data) return null;
        const signed = await sb.storage.from('documents').createSignedUrl(data.storage_path, 300);
        return signed.data?.signedUrl ?? null;
      },
    }),
    [reload, sb, run, rpc, fail, needUser],
  );

  return { state, ready, ...actions };
}

type Store = ReturnType<typeof useStoreImpl>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const store = useStoreImpl();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore fuera de StoreProvider');
  return s;
}

/** La ficha de la profesional que ingresó (o la que el equipo eligió ver). */
export function useCurrentPro(): Pro | undefined {
  const { state } = useStore();
  return state.pros.find((p) => p.id === state.currentProId);
}
