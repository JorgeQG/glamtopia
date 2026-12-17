/**
 * Reputación de la profesional en cinco niveles (de rojo a verde), calculada
 * solo con datos que existen: calificación, faltas registradas y servicios
 * realizados. Una profesional con menos de 3 servicios realizados y sin
 * reseñas no tiene nivel todavía: se muestra como "Nueva".
 */
import type { Booking, Pro } from './types';

export const REPUTATION_LEVELS = [
  { label: 'Roja', color: '#C62828' },
  { label: 'Naranja', color: '#E8711C' },
  { label: 'Amarilla', color: '#E5B90B' },
  { label: 'Verde claro', color: '#7CB342' },
  { label: 'Verde', color: '#00855A' },
] as const;

export interface Reputation {
  level: number | null;
  completed: number;
  cancelledByPro: number;
  penalties: number;
}

export function reputation(pro: Pro, bookings: Booking[]): Reputation {
  const mine = bookings.filter((b) => b.proId === pro.id);
  const completed = mine.filter((b) => b.status === 'completed').length;
  const cancelledByPro = mine.filter((b) => b.cancelledBy === 'pro').length;
  const penalties = pro.penalties.length;
  if (pro.rating === null && completed + pro.reviewCount < 3) return { level: null, completed, cancelledByPro, penalties };

  let level = 4;
  const r = pro.rating ?? 4;
  if (r < 4.6) level -= 1;
  if (r < 4.2) level -= 1;
  if (r < 3.8) level -= 1;
  level -= Math.min(2, penalties);
  if (pro.suspended) level = 0;
  return { level: Math.max(0, level), completed, cancelledByPro, penalties };
}
