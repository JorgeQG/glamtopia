import { describe, expect, it } from 'vitest';
import { SEED_PROS } from '../data/seed';
import { eventLines, eventTotal, lineKey, linesFor, planEvent, pruneAssignments, subQuery, unassigned } from './event';
import { filterListings, normalize } from './listings';
import { reputation } from './reputation';
import { toMinutes } from './schedule';
import type { EventQuery } from './types';

const camila = SEED_PROS.find((p) => p.id === 'pro-camila')!;
const daniela = SEED_PROS.find((p) => p.id === 'pro-daniela')!;
const NOW = new Date('2027-01-01T12:00:00');

const q: EventQuery = {
  venueType: 'hotel',
  commune: 'Las Condes',
  date: '2027-03-06',
  readyBy: '16:00',
  participants: [
    { id: 'p1', label: 'Novia', services: ['makeup_bridal', 'hair_bridal', 'nails_gel'], hairLength: 'long' },
    { id: 'p2', label: 'Dama de honor', services: ['makeup_social'], hairLength: 'medium' },
  ],
  missingSpace: [],
  wantsTrial: true,
};

describe('mi evento', () => {
  it('una línea por persona y servicio', () => {
    expect(eventLines(q)).toHaveLength(4);
  });
  it('cada profesional toma solo lo que ofrece', () => {
    const lines = eventLines(q);
    expect(linesFor(camila, lines).map((l) => l.category)).not.toContain('nails_gel');
    expect(linesFor(daniela, lines).map((l) => l.category)).toEqual(['nails_gel']);
  });
  it('el subevento deja solo esas personas y la prueba solo si hay novia', () => {
    const sub = subQuery(q, new Set([lineKey('p2', 'makeup_social')]));
    expect(sub.participants).toHaveLength(1);
    expect(sub.wantsTrial).toBe(false);
  });
  it('las uñas terminan antes de que llegue la maquilladora', () => {
    const a = {
      [lineKey('p1', 'makeup_bridal')]: camila.id,
      [lineKey('p1', 'hair_bridal')]: camila.id,
      [lineKey('p2', 'makeup_social')]: camila.id,
      [lineKey('p1', 'nails_gel')]: daniela.id,
    };
    const parts = planEvent(SEED_PROS, q, a, [], NOW);
    const nails = parts.find((p) => p.pro.id === daniela.id)!;
    const makeup = parts.find((p) => p.pro.id === camila.id)!;
    expect(nails.result.ok && makeup.result.ok).toBe(true);
    if (nails.result.ok && makeup.result.ok) {
      expect(toMinutes(nails.query.readyBy)).toBe(makeup.result.match.plan.arrivalMin);
    }
    expect(eventTotal(parts).ok).toBe(true);
    expect(unassigned(q, a)).toHaveLength(0);
  });
  it('olvida asignaciones de servicios que la clienta quitó', () => {
    const a = { 'px:makeup_social': camila.id, [lineKey('p2', 'makeup_social')]: camila.id };
    expect(Object.keys(pruneAssignments(q, a))).toEqual([lineKey('p2', 'makeup_social')]);
  });
});

describe('vitrina', () => {
  it('busca sin tildes ni mayúsculas', () => {
    expect(normalize('Peinádo NOVIA')).toBe('peinado novia');
    expect(filterListings(SEED_PROS, { text: 'peinado novia' }).length).toBeGreaterThan(0);
  });
  it('no muestra profesionales sin verificar', () => {
    expect(filterListings(SEED_PROS, {}).some((l) => l.pro.verification !== 'verified')).toBe(false);
  });
  it('ordena por precio', () => {
    const r = filterListings(SEED_PROS, { sort: 'price_asc' });
    expect(r[0]!.service.pricePerPersonClp).toBeLessThanOrEqual(r.at(-1)!.service.pricePerPersonClp);
  });
  it('filtra por comuna cubierta', () => {
    expect(filterListings(SEED_PROS, { commune: 'Concón' }).every((l) => l.pro.coverage['Concón'] !== undefined)).toBe(true);
  });
});

describe('reputación', () => {
  it('sin historial es nueva', () => {
    expect(reputation(daniela, []).level).toBeNull();
  });
  it('las faltas bajan el nivel', () => {
    const clean = reputation(camila, []).level!;
    const withPenalty = reputation({ ...camila, penalties: [{ id: 'x', date: '', reason: '', kind: 'warning' }] }, []).level!;
    expect(withPenalty).toBeLessThan(clean);
  });
});
