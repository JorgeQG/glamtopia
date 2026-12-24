/**
 * Precio de una reserva. Mismas reglas de dinero que Eatopía:
 * - CLP enteros, nunca float en lo guardado; IVA incluido en el total.
 * - Neto = total / 1,19; comisión = tasa × neto; pago a la estilista = neto − comisión.
 * - Comisión elegida por la profesional entre 15% y 30% (a mayor, mejor posición).
 * - Se reserva con el 50% (abono); el saldo se paga el día del evento.
 *
 * Lo que cambia: el subtotal es la suma de servicios por persona (con el
 * largo del pelo), y se suman traslado, kit faltante, prueba previa y recargo
 * por madrugada.
 */
import { categoryLabel, type SpaceNeed } from './catalog';
import { chosenExtras, hairPriceFactor, relevantMissing, unitPrice } from './service';
import type { EventQuery, PriceBreakdown, Pro, ProService } from './types';

export const VAT_RATE = 0.19;
export const MIN_COMMISSION = 15;
export const MAX_COMMISSION = 30;
export const DEPOSIT_RATE = 0.5;
/** Antes de esta hora de inicio aplica el recargo por madrugada. */
export const EARLY_START_HOUR = 7;

export function roundClp(n: number): number {
  return Math.round(n);
}

export function clampCommission(rate: number): number {
  return Math.min(MAX_COMMISSION, Math.max(MIN_COMMISSION, Math.round(rate)));
}

export function splitTotal(totalClp: number, commissionRate: number) {
  const netClp = roundClp(totalClp / (1 + VAT_RATE));
  const commissionClp = roundClp((netClp * clampCommission(commissionRate)) / 100);
  return { netClp, commissionClp, proPayoutClp: netClp - commissionClp };
}

export function depositFor(totalClp: number): { depositClp: number; balanceClp: number } {
  const balanceClp = roundClp(totalClp * DEPOSIT_RATE);
  return { depositClp: totalClp - balanceClp, balanceClp };
}

/** Kit que la estilista lleva para lo que falta. null = no lo lleva (no puede atender). */
export function kitCost(pro: Pro, missing: SpaceNeed[]): number | null {
  let total = 0;
  for (const need of missing) {
    const price = pro.kit[need];
    if (price === undefined) return null;
    total += price;
  }
  return total;
}

export function priceBooking(pro: Pro, q: EventQuery, startMin: number): PriceBreakdown | null {
  const lines: { label: string; amountClp: number }[] = [];
  let servicesClp = 0;
  const used: ProService[] = [];
  for (const p of q.participants) {
    for (const cat of p.services) {
      const svc = pro.services.find((s) => s.category === cat && s.published);
      if (!svc) return null;
      used.push(svc);
      const people = q.participants.filter((x) => x.services.includes(cat)).length;
      const amount = roundClp(unitPrice(svc, people) * hairPriceFactor(p.hairLength, cat, svc));
      servicesClp += amount;
      lines.push({ label: `${p.label}: ${categoryLabel(cat)}`, amountClp: amount });
      for (const e of chosenExtras(svc, p)) {
        servicesClp += e.priceClp;
        lines.push({ label: `${p.label}: ${e.name}`, amountClp: e.priceClp });
      }
    }
  }

  const travelClp = pro.coverage[q.commune];
  if (travelClp === undefined) return null;
  if (travelClp > 0) lines.push({ label: `Traslado a ${q.commune}`, amountClp: travelClp });

  const kitClp = kitCost(pro, relevantMissing(q.missingSpace, used));
  if (kitClp === null) return null;
  if (kitClp > 0) lines.push({ label: 'Kit para el lugar (luz, silla, etc.)', amountClp: kitClp });

  const trialClp = q.wantsTrial && pro.trial.offered ? pro.trial.priceClp : 0;
  if (trialClp > 0) lines.push({ label: 'Prueba previa de novia', amountClp: trialClp });

  const early = startMin < EARLY_START_HOUR * 60;
  const earlySurchargeClp = early ? roundClp((servicesClp * pro.earlyStartSurchargePct) / 100) : 0;
  if (earlySurchargeClp > 0) lines.push({ label: `Inicio antes de las ${EARLY_START_HOUR}:00`, amountClp: earlySurchargeClp });

  const totalClp = servicesClp + travelClp + kitClp + trialClp + earlySurchargeClp;
  const split = splitTotal(totalClp, pro.commissionRate);
  return {
    lines,
    servicesClp,
    travelClp,
    kitClp,
    trialClp,
    earlySurchargeClp,
    totalClp,
    ...split,
    ...depositFor(totalClp),
  };
}

/**
 * Reembolso según cuándo se cancela (misma política que Eatopía).
 * > 7 días: 100%. ≤ 7 días: se pierde el abono. Cancela la profesional: 100%.
 */
export function refundRate(daysBefore: number, cancelledBy: 'client' | 'pro' | 'admin'): number {
  if (cancelledBy !== 'client') return 1;
  return daysBefore > 7 ? 1 : 0;
}

/** Posicionamiento: 65% calificación (3,0–5,0; sin reseñas = 4,0) + 35% comisión. */
export function listingScore(rating: number | null, commissionRate: number): number {
  const r = rating ?? 4;
  const ratingPart = Math.min(1, Math.max(0, (r - 3) / 2));
  const commissionPart = (clampCommission(commissionRate) - MIN_COMMISSION) / (MAX_COMMISSION - MIN_COMMISSION);
  return 0.65 * ratingPart + 0.35 * commissionPart;
}

export function clp(n: number): string {
  return '$' + Math.round(n).toLocaleString('es-CL');
}
