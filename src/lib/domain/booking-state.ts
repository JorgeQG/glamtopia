/**
 * Máquina de estados de la reserva. Es la de Eatopía con un estado nuevo,
 * `trial_pending`: un servicio de novia que exige prueba previa queda
 * confirmado, pero el día del evento no se puede comenzar hasta que la
 * prueba se hizo (o la clienta la omitió por escrito).
 */

export const BOOKING_STATUSES = [
  'pending_payment',
  'expired',
  'confirmed',
  'acknowledged',
  'trial_pending',
  'rejected',
  'in_progress',
  'completed',
  'cancelled',
  'disputed',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const ALLOWED_TRANSITIONS: Readonly<Record<BookingStatus, readonly BookingStatus[]>> = {
  pending_payment: ['confirmed', 'expired', 'cancelled'],
  confirmed: ['acknowledged', 'trial_pending', 'rejected', 'cancelled', 'disputed'],
  acknowledged: ['in_progress', 'cancelled', 'disputed'],
  trial_pending: ['acknowledged', 'cancelled', 'disputed'],
  in_progress: ['completed', 'disputed'],
  completed: ['disputed'],
  disputed: ['completed', 'cancelled'],
  rejected: [],
  expired: [],
  cancelled: [],
};

/** Estados que ocupan la agenda de la estilista. */
export const CALENDAR_HOLDING_STATUSES: readonly BookingStatus[] = [
  'pending_payment',
  'confirmed',
  'acknowledged',
  'trial_pending',
  'in_progress',
];

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: BookingStatus, to: BookingStatus): void {
  if (!canTransition(from, to)) throw new Error(`Transición no permitida: ${from} → ${to}`);
}

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending_payment: 'Esperando pago',
  expired: 'Vencida',
  confirmed: 'Pagada · por confirmar',
  acknowledged: 'Confirmada',
  trial_pending: 'Falta la prueba',
  rejected: 'Rechazada',
  in_progress: 'En curso',
  completed: 'Realizada',
  cancelled: 'Cancelada',
  disputed: 'En disputa',
};

export const STATUS_TONE: Record<BookingStatus, 'neutral' | 'warn' | 'ok' | 'bad'> = {
  pending_payment: 'neutral',
  expired: 'neutral',
  confirmed: 'warn',
  acknowledged: 'ok',
  trial_pending: 'warn',
  rejected: 'bad',
  in_progress: 'ok',
  completed: 'ok',
  cancelled: 'bad',
  disputed: 'bad',
};
