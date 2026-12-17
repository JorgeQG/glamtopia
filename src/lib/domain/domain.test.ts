import { describe, expect, it } from 'vitest';
import { canTransition } from './booking-state';
import { clampCommission, depositFor, listingScore, priceBooking, refundRate, splitTotal } from './pricing';
import { planSchedule, toMinutes, FINAL_BUFFER_MINUTES, SETUP_MINUTES } from './schedule';
import { evaluate } from './search';
import { SEED_PROS } from '../data/seed';
import type { EventQuery, Participant } from './types';

const bride: Participant = { id: 'p1', label: 'Novia', services: ['makeup_bridal', 'hair_bridal'], hairLength: 'long' };
const maid = (i: number): Participant => ({ id: `m${i}`, label: `Dama ${i}`, services: ['makeup_social', 'hair_styling'], hairLength: 'medium' });

describe('dinero', () => {
  it('separa IVA, comisión y pago a la profesional en enteros', () => {
    const s = splitTotal(119_000, 20);
    expect(s.netClp).toBe(100_000);
    expect(s.commissionClp).toBe(20_000);
    expect(s.proPayoutClp).toBe(80_000);
  });
  it('acota la comisión entre 15 y 30', () => {
    expect(clampCommission(5)).toBe(15);
    expect(clampCommission(45)).toBe(30);
  });
  it('el abono más el saldo suman el total aunque sea impar', () => {
    const d = depositFor(100_001);
    expect(d.depositClp + d.balanceClp).toBe(100_001);
  });
  it('reembolsa según anticipación y quién cancela', () => {
    expect(refundRate(10, 'client')).toBe(1);
    expect(refundRate(3, 'client')).toBe(0);
    expect(refundRate(1, 'pro')).toBe(1);
  });
  it('a igual calificación, más comisión ordena antes', () => {
    expect(listingScore(4.8, 25)).toBeGreaterThan(listingScore(4.8, 15));
  });
});

describe('cronograma hacia atrás', () => {
  it('con una sola persona del equipo, el inicio es la suma de todo antes de la hora lista', () => {
    const plan = planSchedule([bride, maid(1)], [], toMinutes('12:00'), 1);
    const work = plan.lanes[0]!.slots.reduce((s, x) => s + (x.endMin - x.startMin), 0);
    expect(plan.startMin).toBe(toMinutes('12:00') - FINAL_BUFFER_MINUTES - work);
    expect(plan.arrivalMin).toBe(plan.startMin - SETUP_MINUTES);
  });
  it('la novia termina al último', () => {
    const plan = planSchedule([maid(1), bride, maid(2)], [], toMinutes('12:00'), 1);
    const last = plan.lanes[0]!.slots.at(-1)!;
    expect(last.participantId).toBe('p1');
  });
  it('dos manos parten más tarde que una', () => {
    const people = [bride, maid(1), maid(2), maid(3)];
    const one = planSchedule(people, [], toMinutes('12:00'), 1);
    const two = planSchedule(people, [], toMinutes('12:00'), 2);
    expect(two.startMin).toBeGreaterThan(one.startMin);
  });
  it('el pelo largo toma más tiempo', () => {
    const short = planSchedule([{ ...bride, hairLength: 'short' }], [], 720, 1);
    const long = planSchedule([{ ...bride, hairLength: 'extra_long' }], [], 720, 1);
    expect(long.makespan).toBeGreaterThan(short.makespan);
  });
});

describe('estados', () => {
  it('una reserva con prueba pendiente no puede empezar', () => {
    expect(canTransition('trial_pending', 'in_progress')).toBe(false);
    expect(canTransition('trial_pending', 'acknowledged')).toBe(true);
  });
  it('lo terminal no se mueve', () => {
    expect(canTransition('cancelled', 'confirmed')).toBe(false);
  });
});

describe('búsqueda y precio', () => {
  const pro = SEED_PROS[0]!;
  const q: EventQuery = {
    venueType: 'event_center',
    commune: 'Las Condes',
    date: '2027-03-06',
    readyBy: '16:00',
    participants: [bride, maid(1)],
    missingSpace: [],
    wantsTrial: true,
  };
  it('cotiza servicios, traslado y prueba', () => {
    const plan = planSchedule(q.participants, pro.services, toMinutes(q.readyBy), pro.teamSize);
    const price = priceBooking(pro, q, plan.startMin)!;
    expect(price.totalClp).toBe(price.servicesClp + price.travelClp + price.kitClp + price.trialClp + price.earlySurchargeClp);
    expect(price.trialClp).toBe(pro.trial.priceClp);
  });
  it('una comuna sin cobertura no se ofrece', () => {
    const r = evaluate(pro, { ...q, commune: 'Concón' }, [], new Date('2027-01-20'));
    expect(r.ok).toBe(false);
  });
  it('empezar de madrugada suma el recargo', () => {
    const plan = planSchedule(q.participants, pro.services, toMinutes('08:00'), pro.teamSize);
    const price = priceBooking(pro, { ...q, readyBy: '08:00' }, plan.startMin)!;
    expect(price.earlySurchargeClp).toBeGreaterThan(0);
  });
});
