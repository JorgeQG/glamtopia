'use client';

/**
 * Estado de la demostración, guardado en localStorage.
 *
 * En producción esto no existe: cada acción es una Server Action que llama a
 * una función SECURITY DEFINER de Postgres que valida quién la hace (como
 * `claim_quote()` en Eatopía). Aquí cada acción usa las mismas reglas puras
 * de `lib/domain` para que la demo se comporte como el sistema real.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { assertTransition } from './domain/booking-state';
import { pruneAssignments, type Assignments, type EventPart } from './domain/event';
import { refundRate } from './domain/pricing';
import { isBride } from './domain/schedule';
import type {
  AppNotification, Booking, EventQuery, Incident, IncidentKind, Message, Pro, Question, Review, Role, Venue, VenueAccess,
} from './domain/types';
import { DEMO_CLIENT, SEED_MESSAGES, SEED_PROS, SEED_QUESTIONS, SEED_REVIEWS, SEED_VENUES, seedBookings } from './data/seed';

const KEY = 'glamtopia-demo-v2';
export const DEMO_PRO_ID = 'pro-camila';

interface State {
  role: Role;
  signedIn: boolean;
  currentProId: string;
  pros: Pro[];
  bookings: Booking[];
  reviews: Review[];
  venues: Venue[];
  questions: Question[];
  messages: Message[];
  notifications: AppNotification[];
  favorites: string[];
  draft: EventQuery | null;
  assignments: Assignments;
  adminLog: { at: string; text: string }[];
}

function initial(): State {
  return {
    role: 'client',
    signedIn: false,
    currentProId: DEMO_PRO_ID,
    pros: SEED_PROS,
    bookings: seedBookings(),
    reviews: SEED_REVIEWS,
    venues: SEED_VENUES,
    questions: SEED_QUESTIONS,
    messages: SEED_MESSAGES,
    notifications: [
      { id: 'n0', to: 'pro', proId: DEMO_PRO_ID, text: 'Nueva reserva pagada GL-2041. Confírmala antes de mañana.', href: '/panel/reserva/b1', at: new Date().toISOString(), read: false },
      { id: 'n1', to: 'pro', proId: DEMO_PRO_ID, text: 'Tienes una pregunta sin responder.', href: '/panel?s=preguntas', at: new Date().toISOString(), read: false },
    ],
    favorites: [],
    draft: null,
    assignments: {},
    adminLog: [],
  };
}

const now = () => new Date().toISOString();
const uid = (p: string) => `${p}${Date.now()}${Math.floor(Math.random() * 1000)}`;

function notify(s: State, n: Omit<AppNotification, 'id' | 'at' | 'read'>): State {
  return { ...s, notifications: [{ ...n, id: uid('n'), at: now(), read: false }, ...s.notifications].slice(0, 80) };
}

function log(s: State, text: string): State {
  return { ...s, adminLog: [{ at: now(), text }, ...s.adminLog].slice(0, 60) };
}

function move(b: Booking, to: Booking['status']): Partial<Booking> {
  assertTransition(b.status, to);
  return { status: to };
}

function useStoreImpl() {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...initial(), ...(JSON.parse(raw) as Partial<State>) });
    } catch {
      // Estado guardado ilegible: se parte de cero.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  /** Cambia una reserva y, si se da, avisa y registra. */
  const patchBooking = useCallback(
    (id: string, fn: (b: Booking, s: State) => Partial<Booking>, after?: (s: State, b: Booking) => State) => {
      setState((s) => {
        const b = s.bookings.find((x) => x.id === id);
        if (!b) return s;
        const nb = { ...b, ...fn(b, s) };
        const next = { ...s, bookings: s.bookings.map((x) => (x.id === id ? nb : x)) };
        return after ? after(next, nb) : next;
      });
    },
    [],
  );

  const actions = useMemo(
    () => ({
      setRole: (role: Role) => setState((s) => ({ ...s, role })),
      reset: () => setState(initial()),
      signIn: () => setState((s) => ({ ...s, signedIn: true })),
      signOut: () => setState((s) => ({ ...s, signedIn: false })),
      setCurrentPro: (id: string) => setState((s) => ({ ...s, currentProId: id })),

      // Mi evento (carrito)
      setDraft: (draft: EventQuery) => setState((s) => ({ ...s, draft, assignments: pruneAssignments(draft, s.assignments) })),
      assign: (keys: string[], proId: string) =>
        setState((s) => ({ ...s, assignments: { ...s.assignments, ...Object.fromEntries(keys.map((k) => [k, proId])) } })),
      unassignPro: (proId: string) =>
        setState((s) => ({ ...s, assignments: Object.fromEntries(Object.entries(s.assignments).filter(([, p]) => p !== proId)) })),
      clearEvent: () => setState((s) => ({ ...s, draft: null, assignments: {} })),
      toggleFavorite: (proId: string) =>
        setState((s) => ({ ...s, favorites: s.favorites.includes(proId) ? s.favorites.filter((x) => x !== proId) : [...s.favorites, proId] })),

      /** create_quote + claim_quote + pago, para todas las profesionales del evento. Devuelve el id del evento. */
      checkout(parts: EventPart[], access: VenueAccess, beautyNotes: string, payFull: boolean): string {
        const eventId = uid('ev');
        setState((s) => {
          let next = s;
          const created: Booking[] = [];
          for (const part of parts) {
            if (!part.result.ok) continue;
            const { match } = part.result;
            const ack = new Date();
            ack.setDate(ack.getDate() + 1);
            const b: Booking = {
              id: uid('b'),
              eventId,
              code: `GL-${Math.floor(2100 + Math.random() * 7800)}`,
              proId: part.pro.id,
              clientId: DEMO_CLIENT.id,
              clientName: DEMO_CLIENT.name,
              status: 'confirmed',
              query: part.query,
              access,
              beautyNotes,
              price: match.price,
              commissionRate: part.pro.commissionRate,
              arrivalMin: match.plan.arrivalMin,
              startMin: match.plan.startMin,
              endMin: match.plan.endMin,
              lanes: match.plan.lanes,
              createdAt: now(),
              ackDeadline: ack.toISOString().slice(0, 10),
              depositPaid: true,
              balancePaid: payFull,
              trialDate: null,
              trialDone: false,
              proArrivedAt: null,
              refundRate: null,
              cancelledBy: null,
              incident: null,
            };
            created.push(b);
            next = notify(next, { to: 'pro', proId: part.pro.id, text: `Nueva reserva pagada ${b.code} para el ${b.query.date}. Confírmala antes del final de mañana.`, href: `/panel/reserva/${b.id}` });
          }
          next = notify(next, { to: 'client', text: `Pagaste tu evento. ${created.length === 1 ? 'La profesional' : 'Las profesionales'} confirmará${created.length === 1 ? '' : 'n'} antes del final de mañana.`, href: '/cuenta' });
          return { ...next, bookings: [...created, ...next.bookings], assignments: {}, draft: null };
        });
        return eventId;
      },

      // Preguntas y mensajes
      ask: (proId: string, text: string) =>
        setState((s) =>
          notify({ ...s, questions: [{ id: uid('q'), proId, author: 'Clienta', text, answer: null, createdAt: now().slice(0, 10), answeredAt: null }, ...s.questions] }, {
            to: 'pro', proId, text: 'Te hicieron una pregunta nueva.', href: '/panel?s=preguntas',
          }),
        ),
      answer: (questionId: string, text: string) =>
        setState((s) => {
          const q = s.questions.find((x) => x.id === questionId);
          const pro = s.pros.find((p) => p.id === q?.proId);
          return notify({ ...s, questions: s.questions.map((x) => (x.id === questionId ? { ...x, answer: text, answeredAt: now().slice(0, 10) } : x)) }, {
            to: 'client', text: `${pro?.name.split(' ')[0] ?? 'La profesional'} respondió tu pregunta.`, href: pro ? `/profesional/${pro.slug}#preguntas` : '/',
          });
        }),
      sendMessage: (bookingId: string, from: Message['from'], text: string) =>
        setState((s) => {
          const b = s.bookings.find((x) => x.id === bookingId);
          const next = { ...s, messages: [...s.messages, { id: uid('m'), bookingId, from, text, at: now() }] };
          if (!b) return next;
          return from === 'client'
            ? notify(next, { to: 'pro', proId: b.proId, text: `Mensaje nuevo de ${b.clientName.split(' ')[0]} (${b.code}).`, href: `/panel/reserva/${b.id}` })
            : notify(next, { to: 'client', text: `Mensaje nuevo sobre tu reserva ${b.code}.`, href: `/cuenta/reserva/${b.id}` });
        }),
      markRead: (to: AppNotification['to'], proId?: string) =>
        setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.to === to && (!proId || n.proId === proId) ? { ...n, read: true } : n)) })),

      // Profesional
      registerPro: (pro: Pro) =>
        setState((s) =>
          log(
            notify({ ...s, pros: [...s.pros, pro], currentProId: pro.id, role: 'pro' }, { to: 'admin', text: `${pro.name} envió su postulación para revisión.`, href: '/admin?s=verificacion' }),
            `Postulación recibida: ${pro.name}`,
          ),
        ),
      acknowledge: (id: string) =>
        patchBooking(
          id,
          (b, s) => {
            const pro = s.pros.find((p) => p.id === b.proId);
            const needsTrial = !!pro?.trial.requiredForBridal && b.query.participants.some(isBride) && !b.trialDone;
            return move(b, needsTrial ? 'trial_pending' : 'acknowledged');
          },
          (s, b) => notify(s, { to: 'client', text: `Tu profesional confirmó la reserva ${b.code}.${b.status === 'trial_pending' ? ' Falta agendar la prueba de novia.' : ''}`, href: `/cuenta/reserva/${b.id}` }),
        ),
      reject: (id: string) =>
        setState((s) => {
          const b = s.bookings.find((x) => x.id === id);
          if (!b) return s;
          assertTransition(b.status, 'rejected');
          const next = {
            ...s,
            bookings: s.bookings.map((x) => (x.id === id ? { ...x, status: 'rejected' as const, refundRate: 1, cancelledBy: 'pro' as const } : x)),
            pros: s.pros.map((p) =>
              p.id === b.proId
                ? { ...p, penalties: [...p.penalties, { id: uid('pn'), date: now().slice(0, 10), reason: `Rechazó ${b.code}`, kind: p.penalties.length ? ('surcharge' as const) : ('warning' as const) }] }
                : p,
            ),
          };
          return log(
            notify(notify(next, { to: 'client', text: `La profesional no puede atender ${b.code}. Te devolvemos el 100% y te ayudamos a buscar otra.`, href: `/cuenta/reserva/${b.id}` }), {
              to: 'admin', text: `${b.code} rechazada: reembolso del 100% pendiente.`, href: '/admin?s=dinero',
            }),
            `${b.code}: rechazada por la profesional`,
          );
        }),
      scheduleTrial: (id: string, date: string) =>
        patchBooking(id, () => ({ trialDate: date }), (s, b) => notify(s, { to: 'client', text: `Tu prueba de novia quedó para el ${date}.`, href: `/cuenta/reserva/${b.id}` })),
      trialDone: (id: string) => patchBooking(id, (b) => ({ trialDone: true, ...(b.status === 'trial_pending' ? move(b, 'acknowledged') : {}) })),
      arrived: (id: string) =>
        patchBooking(id, () => ({ proArrivedAt: now() }), (s, b) => notify(s, { to: 'client', text: `Tu profesional llegó (${b.code}). Confirma su llegada para comenzar.`, href: `/cuenta/reserva/${b.id}` })),
      updatePro: (id: string, patch: Partial<Pro>) => setState((s) => ({ ...s, pros: s.pros.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
      reportReview: (id: string) =>
        setState((s) => notify({ ...s, reviews: s.reviews.map((r) => (r.id === id ? { ...r, reported: true } : r)) }, { to: 'admin', text: 'Una profesional reportó una opinión.', href: '/admin?s=opiniones' })),

      // Cliente
      payBalance: (id: string) =>
        patchBooking(id, () => ({ balancePaid: true }), (s, b) => notify(s, { to: 'pro', proId: b.proId, text: `Saldo pagado en ${b.code}: puedes comenzar.`, href: `/panel/reserva/${b.id}` })),
      confirmStart: (id: string) =>
        patchBooking(id, (b) => {
          if (!b.balancePaid) throw new Error('Falta pagar el saldo');
          return move(b, 'in_progress');
        }),
      complete: (id: string) => patchBooking(id, (b) => move(b, 'completed')),
      cancelByClient: (id: string) =>
        patchBooking(
          id,
          (b) => {
            const days = (new Date(`${b.query.date}T12:00:00`).getTime() - Date.now()) / 86_400_000;
            return { ...move(b, 'cancelled'), cancelledBy: 'client', refundRate: refundRate(days, 'client') };
          },
          (s, b) => log(notify(s, { to: 'pro', proId: b.proId, text: `La clienta canceló ${b.code}.`, href: `/panel/reserva/${b.id}` }), `${b.code}: cancelada por la clienta`),
        ),
      reportIncident: (id: string, kind: IncidentKind, description: string) =>
        patchBooking(
          id,
          (b) => {
            const incident: Incident = { kind, description, reportedAt: now(), resolved: false, resolution: null };
            return { ...move(b, 'disputed'), incident };
          },
          (s, b) => notify(s, { to: 'admin', text: `Incidente en ${b.code}.`, href: '/admin?s=incidentes' }),
        ),
      review: (bookingId: string, rating: number, comment: string, withPhoto: boolean) =>
        setState((s) => {
          const b = s.bookings.find((x) => x.id === bookingId);
          if (!b || b.status !== 'completed' || s.reviews.some((r) => r.bookingId === bookingId)) return s;
          return notify({ ...s, reviews: [{ id: uid('r'), bookingId, proId: b.proId, author: 'Valentina S.', rating, comment, withPhoto, hidden: false, createdAt: now().slice(0, 10) }, ...s.reviews] }, {
            to: 'pro', proId: b.proId, text: `Recibiste una opinión de ${rating} estrellas.`, href: '/panel?s=reputacion',
          });
        }),

      // Equipo
      verifyPro: (id: string, approve: boolean) =>
        setState((s) => {
          const pro = s.pros.find((p) => p.id === id);
          const next = {
            ...s,
            pros: s.pros.map((p) =>
              p.id === id
                ? {
                    ...p,
                    verification: approve ? ('verified' as const) : ('rejected' as const),
                    documents: p.documents.map((d) => ({ ...d, status: approve ? ('approved' as const) : ('rejected' as const) })),
                    portfolio: p.portfolio.map((f) => ({ ...f, approved: approve || f.approved })),
                    bank: p.bank && approve ? { ...p.bank, status: 'approved' as const } : p.bank,
                  }
                : p,
            ),
          };
          return log(
            notify(next, { to: 'pro', proId: id, text: approve ? 'Tu cuenta fue verificada. Tus servicios ya aparecen en la búsqueda.' : 'Tu postulación necesita cambios. Revisa los documentos.', href: '/panel' }),
            `Verificación ${approve ? 'aprobada' : 'rechazada'}: ${pro?.name}`,
          );
        }),
      approvePhoto: (proId: string, photoId: string, approve: boolean) =>
        setState((s) => ({
          ...s,
          pros: s.pros.map((p) =>
            p.id === proId ? { ...p, portfolio: approve ? p.portfolio.map((f) => (f.id === photoId ? { ...f, approved: true } : f)) : p.portfolio.filter((f) => f.id !== photoId) } : p,
          ),
        })),
      setSuspended: (id: string, suspended: boolean) =>
        setState((s) => log({ ...s, pros: s.pros.map((p) => (p.id === id ? { ...p, suspended } : p)) }, `${suspended ? 'Suspendida' : 'Reactivada'}: ${s.pros.find((p) => p.id === id)?.name}`)),
      resolveIncident: (id: string, resolution: string, refund: number) =>
        patchBooking(
          id,
          (b) => ({
            ...move(b, refund > 0 ? 'cancelled' : 'completed'),
            refundRate: refund > 0 ? refund : b.refundRate,
            incident: b.incident ? { ...b.incident, resolved: true, resolution } : null,
          }),
          (s, b) => log(notify(s, { to: 'client', text: `Resolvimos el incidente de ${b.code}: ${resolution}.`, href: `/cuenta/reserva/${b.id}` }), `Incidente ${b.code}: ${resolution}`),
        ),
      hideReview: (id: string) => setState((s) => ({ ...s, reviews: s.reviews.map((r) => (r.id === id ? { ...r, hidden: !r.hidden, reported: false } : r)) })),
      togglePartner: (id: string) => setState((s) => ({ ...s, venues: s.venues.map((v) => (v.id === id ? { ...v, partner: !v.partner } : v)) })),
    }),
    [patchBooking],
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

/** La profesional con la que está la demo en modo Profesional. */
export function useCurrentPro(): Pro | undefined {
  const { state } = useStore();
  return state.pros.find((p) => p.id === state.currentProId);
}
