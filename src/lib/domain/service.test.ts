import { describe, expect, it } from 'vitest';
import { METROPOLITANA_MAP } from '@/components/coverage-map/geo/metropolitana';
import { VALPARAISO_MAP } from '@/components/coverage-map/geo/valparaiso';
import { SEED_PROS } from '../data/seed';
import { sampleDetails } from '../data/service-samples';
import { COMMUNE_REGIONS, SERVICE_CATEGORIES } from './catalog';
import { priceBooking } from './pricing';
import { planSchedule } from './schedule';
import { evaluate } from './search';
import { editable, GROUP_OPTIONS, groupOf, newService, publishMissing, relevantMissing, serviceErrors, stepMinutes, suggestedSteps, unitPrice } from './service';
import type { EventQuery, Participant, Pro, ProService } from './types';

const base = SEED_PROS.find((p) => p.slug === 'camila-r')!;
const withDetails = (p: Pro): Pro => ({ ...p, services: p.services.map((s) => ({ ...s, details: sampleDetails(p.slug, s) })) });
const camila = withDetails(base);
const guest = (i: number, extra: Partial<Participant> = {}): Participant => ({ id: `g${i}`, label: `Invitada ${i}`, services: ['makeup_social'], hairLength: 'short', ...extra });
const query = (participants: Participant[], extra: Partial<EventQuery> = {}): EventQuery => ({ venueType: 'home', commune: 'Las Condes', date: '2030-06-15', readyBy: '16:00', participants, missingSpace: [], wantsTrial: false, ...extra });
const social = camila.services.find((s) => s.category === 'makeup_social')!;

describe('armar un servicio', () => {
  it('sugiere pasos que suman la duración, en todos los rubros', () => {
    for (const c of SERVICE_CATEGORIES)
      for (const m of [10, 20, 35, c.baseMinutes, 240]) {
        const steps = suggestedSteps(c.id, m);
        expect(stepMinutes(steps)).toBe(m);
        expect(steps.every((s) => s.minutes >= 5)).toBe(true);
      }
  });
  it('un servicio nuevo no tiene errores, pero le falta para publicar', () => {
    for (const c of SERVICE_CATEGORIES) expect(serviceErrors(newService(c.id))).toEqual({});
    expect(publishMissing(newService('makeup_social'))).toEqual(['una foto', 'qué incluye', 'una ocasión']);
  });
  it('detecta tramos repetidos, adicionales sin nombre y precio fuera de rango', () => {
    const s = editable(newService('hair_cut'));
    const bad: ProService = { ...s, pricePerPersonClp: 0, details: { ...s.details, tiers: [{ from: 3, priceClp: 9000 }, { from: 3, priceClp: 8000 }], extras: [{ id: 'x', name: '', priceClp: 0, minutes: 0 }] } };
    expect(Object.keys(serviceErrors(bad)).sort()).toEqual(['extras', 'price', 'tiers']);
  });
  it('los datos de muestra usan solo opciones de su rubro', () => {
    for (const p of SEED_PROS)
      for (const s of p.services) {
        const d = sampleDetails(p.slug, s);
        const o = GROUP_OPTIONS[groupOf(s.category)];
        for (const x of d.styles) expect(o.styles).toContain(x);
        for (const x of d.suitedFor) expect(o.suitedFor).toContain(x);
        for (const x of d.contains) expect(o.contains).toContain(x);
        expect(serviceErrors({ ...s, details: d })).toEqual({});
        expect(stepMinutes(d.steps)).toBe(s.minutes);
      }
  });
});

describe('precio y tiempo con la ficha', () => {
  it('el precio por grupo rige desde el tramo', () => {
    expect(unitPrice(social, 3)).toBe(social.pricePerPersonClp);
    expect(unitPrice(social, 4)).toBeLessThan(social.pricePerPersonClp);
    expect(unitPrice(social, 9)).toBeLessThan(unitPrice(social, 4));
  });
  it('el adicional suma precio y minutos solo a quien lo pidió, e ignora los de otra profesional', () => {
    const x = social.details!.extras![0]!;
    const plain = query([guest(1), guest(2)]);
    const extra = query([guest(1, { extras: [x.id, 'de-otra-persona'] }), guest(2)]);
    const start = 12 * 60;
    expect(priceBooking(camila, extra, start)!.servicesClp - priceBooking(camila, plain, start)!.servicesClp).toBe(x.priceClp);
    const len = (q: EventQuery) => planSchedule(q.participants, camila.services, 960, 1).lanes.flatMap((l) => l.slots).reduce((s, y) => s + y.endMin - y.startMin, 0);
    expect(len(extra) - len(plain)).toBe(x.minutes);
  });
  it('sin ficha cotiza como antes: +15% con pelo medio', () => {
    const hair = base.services.find((s) => s.category === 'hair_styling')!;
    const q = query([guest(1, { services: ['hair_styling'], hairLength: 'medium' })]);
    expect(priceBooking(base, q, 720)!.servicesClp).toBe(Math.round(hair.pricePerPersonClp * 1.15));
  });
  it('solo cobra el kit que el servicio usa', () => {
    expect(relevantMissing(['sink', 'table'], [{ ...social, details: { needs: ['table'] } }])).toEqual(['table']);
    expect(relevantMissing(['sink'], [{ ...social, details: undefined }])).toEqual(['sink']);
  });
  it('respeta el mínimo de personas', () => {
    const pro: Pro = { ...camila, services: camila.services.map((s) => ({ ...s, details: { ...s.details, minPeople: 2 } })) };
    expect(evaluate(pro, query([guest(1)]), [])).toMatchObject({ ok: false, reason: 'too_few_people' });
    expect(evaluate(pro, query([guest(1), guest(2)]), []).ok).toBe(true);
  });
});

it('las comunas del catálogo son las del mapa', () => {
  const maps = { metropolitana: METROPOLITANA_MAP, valparaiso: VALPARAISO_MAP };
  for (const r of COMMUNE_REGIONS) expect([...r.communes].sort()).toEqual(maps[r.id].communes.map((c) => c.name).sort());
  for (const p of SEED_PROS) for (const c of Object.keys(p.coverage)) expect(COMMUNE_REGIONS.some((r) => (r.communes as readonly string[]).includes(c))).toBe(true);
});
