/**
 * Búsqueda. En Eatopía `search_menus()` devuelve *menús*; aquí devuelve
 * *profesionales* (o equipos) capaces de atender a TODAS las personas del
 * evento, con su cotización ya armada: el cliente arma un "carrito" de
 * servicios por persona y lo que se compara es quién lo cumple todo.
 */
import { CALENDAR_HOLDING_STATUSES } from './booking-state';
import { listingScore, priceBooking } from './pricing';
import { detailsOf } from './service';
import { planSchedule, toMinutes, TRAVEL_GAP_MINUTES, type PlanResult } from './schedule';
import type { Booking, EventQuery, PriceBreakdown, Pro } from './types';

export type Rejection =
  | 'not_verified'
  | 'suspended'
  | 'no_coverage'
  | 'venue_type'
  | 'missing_service'
  | 'too_many_people'
  | 'too_few_people'
  | 'missing_kit'
  | 'closed_that_day'
  | 'outside_hours'
  | 'busy'
  | 'notice';

export const REJECTION_LABEL: Record<Rejection, string> = {
  not_verified: 'Sin verificar',
  suspended: 'Suspendida',
  no_coverage: 'No cubre esa comuna',
  venue_type: 'No atiende ese tipo de lugar',
  missing_service: 'No ofrece todos los servicios pedidos',
  too_many_people: 'Son más personas de las que atiende',
  too_few_people: 'Pide un mínimo de personas para uno de los servicios',
  missing_kit: 'No lleva lo que falta en el lugar',
  closed_that_day: 'No trabaja ese día',
  outside_hours: 'El horario de inicio queda fuera de su jornada',
  busy: 'Ya tiene otro evento a esa hora',
  notice: 'Pide más anticipación',
};

export interface Match {
  pro: Pro;
  plan: PlanResult;
  price: PriceBreakdown;
  score: number;
}

export function weekday(date: string): number {
  return new Date(`${date}T12:00:00`).getDay();
}

export function evaluate(
  pro: Pro,
  q: EventQuery,
  bookings: Booking[],
  now: Date = new Date(),
): { ok: true; match: Match } | { ok: false; reason: Rejection } {
  if (pro.verification !== 'verified') return { ok: false, reason: 'not_verified' };
  if (pro.suspended) return { ok: false, reason: 'suspended' };
  if (pro.coverage[q.commune] === undefined) return { ok: false, reason: 'no_coverage' };
  if (!pro.venueTypes.includes(q.venueType)) return { ok: false, reason: 'venue_type' };
  const needed = new Set(q.participants.flatMap((p) => p.services));
  for (const c of needed) if (!pro.services.some((s) => s.category === c && s.published)) return { ok: false, reason: 'missing_service' };
  if (q.participants.length > pro.maxPeople) return { ok: false, reason: 'too_many_people' };
  for (const c of needed) {
    const people = q.participants.filter((p) => p.services.includes(c)).length;
    if (people < detailsOf(pro.services.find((s) => s.category === c)).minPeople) return { ok: false, reason: 'too_few_people' };
  }

  const plan = planSchedule(q.participants, pro.services, toMinutes(q.readyBy), pro.teamSize);
  const hours = pro.weeklyHours[weekday(q.date)];
  if (!hours || pro.blockedDates.includes(q.date)) return { ok: false, reason: 'closed_that_day' };
  if (plan.arrivalMin < hours[0] * 60 || plan.endMin > hours[1] * 60) return { ok: false, reason: 'outside_hours' };

  const start = new Date(`${q.date}T00:00:00`);
  start.setMinutes(plan.arrivalMin);
  if ((start.getTime() - now.getTime()) / 3_600_000 < pro.minNoticeHours) return { ok: false, reason: 'notice' };

  const clash = bookings.some(
    (b) =>
      b.proId === pro.id &&
      b.query.date === q.date &&
      CALENDAR_HOLDING_STATUSES.includes(b.status) &&
      plan.arrivalMin < b.endMin + TRAVEL_GAP_MINUTES &&
      b.arrivalMin < plan.endMin + TRAVEL_GAP_MINUTES,
  );
  if (clash) return { ok: false, reason: 'busy' };

  const price = priceBooking(pro, q, plan.startMin);
  if (!price) return { ok: false, reason: 'missing_kit' };
  return { ok: true, match: { pro, plan, price, score: listingScore(pro.rating, pro.commissionRate) } };
}

export function searchPros(pros: Pro[], q: EventQuery, bookings: Booking[], now?: Date) {
  const matches: Match[] = [];
  const rejected: { pro: Pro; reason: Rejection }[] = [];
  for (const pro of pros) {
    const r = evaluate(pro, q, bookings, now);
    if (r.ok) matches.push(r.match);
    else rejected.push({ pro, reason: r.reason });
  }
  matches.sort((a, b) => b.score - a.score);
  return { matches, rejected };
}
