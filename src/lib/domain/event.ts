/**
 * "Mi evento": el carrito. Cada línea es una persona con un servicio
 * (Novia · Maquillaje de novia). Una línea se asigna a una profesional, y un
 * evento puede repartirse entre varias: maquillaje y peinado con una, uñas
 * con otra, barbería para el novio con un tercero. Se paga todo junto y
 * queda una reserva por profesional, con el mismo `eventId`.
 *
 * Coordinación entre profesionales: las uñas van antes que maquillaje y
 * peinado (no se puede pintar las uñas a alguien mientras la maquillan, y el
 * esmalte necesita secar). Una profesional que solo hace uñas termina cuando
 * empieza la primera de las demás; el resto termina a la hora "listas a las".
 */
import { categoryLabel, SERVICE_CATEGORIES, type ServiceCategoryId } from './catalog';
import { evaluate, type Match, type Rejection } from './search';
import { fmtMinutes, isBride } from './schedule';
import type { Booking, EventQuery, Pro } from './types';

export interface EventLine {
  key: string;
  participantId: string;
  label: string;
  category: ServiceCategoryId;
}

/** Asignación: clave de línea → id de la profesional. */
export type Assignments = Record<string, string>;

export const lineKey = (participantId: string, category: ServiceCategoryId) => `${participantId}:${category}`;

export function eventLines(q: EventQuery): EventLine[] {
  return q.participants.flatMap((p) => p.services.map((category) => ({ key: lineKey(p.id, category), participantId: p.id, label: p.label, category })));
}

export function offers(pro: Pro, category: ServiceCategoryId): boolean {
  return pro.services.some((s) => s.category === category && s.published);
}

/** Las líneas que esta profesional puede hacer, de las que se le pasan. */
export function linesFor(pro: Pro, lines: EventLine[]): EventLine[] {
  return lines.filter((l) => offers(pro, l.category));
}

/** El evento reducido a ciertas líneas: solo esas personas y esos servicios. */
export function subQuery(q: EventQuery, keys: ReadonlySet<string>): EventQuery {
  const participants = q.participants
    .map((p) => ({ ...p, services: p.services.filter((c) => keys.has(lineKey(p.id, c))) }))
    .filter((p) => p.services.length > 0);
  const hasBridal = participants.some(isBride);
  return { ...q, participants, wantsTrial: q.wantsTrial && hasBridal };
}

/** Quita asignaciones de líneas que ya no existen (la clienta editó el evento). */
export function pruneAssignments(q: EventQuery, a: Assignments): Assignments {
  const valid = new Set(eventLines(q).map((l) => l.key));
  return Object.fromEntries(Object.entries(a).filter(([k]) => valid.has(k)));
}

export function unassigned(q: EventQuery, a: Assignments): EventLine[] {
  return eventLines(q).filter((l) => !a[l.key]);
}

export function byPro(a: Assignments): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [key, proId] of Object.entries(a)) (out[proId] ??= []).push(key);
  return out;
}

const isNails = (c: ServiceCategoryId) => SERVICE_CATEGORIES.find((x) => x.id === c)?.group === 'Uñas';

export interface EventPart {
  pro: Pro;
  keys: string[];
  query: EventQuery;
  result: { ok: true; match: Match } | { ok: false; reason: Rejection };
}

/** Cotiza cada parte del evento, coordinando las uñas antes que el resto. */
export function planEvent(pros: Pro[], q: EventQuery, a: Assignments, bookings: Booking[], now?: Date): EventPart[] {
  const groups = byPro(a);
  const entries = Object.entries(groups)
    .map(([proId, keys]) => ({ pro: pros.find((p) => p.id === proId), keys }))
    .filter((e): e is { pro: Pro; keys: string[] } => !!e.pro);

  const early = entries.filter((e) => e.keys.every((k) => isNails(k.split(':')[1] as ServiceCategoryId)));
  const late = entries.filter((e) => !early.includes(e));

  const parts: EventPart[] = late.map(({ pro, keys }) => {
    const query = subQuery(q, new Set(keys));
    return { pro, keys, query, result: evaluate(pro, query, bookings, now) };
  });

  const lateStarts = parts.flatMap((p) => (p.result.ok ? [p.result.match.plan.arrivalMin] : []));
  const earlyReady = lateStarts.length ? fmtMinutes(Math.min(...lateStarts)) : q.readyBy;
  for (const { pro, keys } of early) {
    const query = { ...subQuery(q, new Set(keys)), readyBy: earlyReady };
    parts.unshift({ pro, keys, query, result: evaluate(pro, query, bookings, now) });
  }
  return parts;
}

export function eventTotal(parts: EventPart[]): { totalClp: number; depositClp: number; ok: boolean } {
  let totalClp = 0;
  let depositClp = 0;
  let ok = parts.length > 0;
  for (const p of parts) {
    if (!p.result.ok) ok = false;
    else {
      totalClp += p.result.match.price.totalClp;
      depositClp += p.result.match.price.depositClp;
    }
  }
  return { totalClp, depositClp, ok };
}

export function lineLabel(l: EventLine): string {
  return `${l.label}: ${categoryLabel(l.category)}`;
}
