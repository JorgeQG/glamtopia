/**
 * Cronograma hacia atrás.
 *
 * La gran diferencia con Eatopía: allá el cliente elige la hora de inicio y
 * el chef cocina un menú de duración fija. Aquí el cliente dice **a qué hora
 * tienen que estar todas listas**, y el inicio se calcula sumando lo que
 * toma cada persona, repartido entre las manos del equipo.
 *
 * Reparto: "trabajo más largo primero" (LPT) a la persona del equipo que
 * queda libre antes. Los servicios de una misma persona van seguidos, en el
 * orden maquillaje → peinado → uñas, y la novia termina al último (es la que
 * más tiempo tiene que verse perfecta y la de las fotos).
 */
import { HAIR_CATEGORIES, HAIR_LENGTHS, SERVICE_CATEGORIES, type ServiceCategoryId } from './catalog';
import type { Participant, ProService, ScheduleLane } from './types';

/** Montaje del puesto antes del primer servicio. */
export const SETUP_MINUTES = 20;
/** Margen al final para retoques y fotos. */
export const FINAL_BUFFER_MINUTES = 15;
/** Traslado mínimo entre dos eventos de la misma estilista el mismo día. */
export const TRAVEL_GAP_MINUTES = 60;

export function hairFactor(p: Participant, category: ServiceCategoryId): number {
  if (!HAIR_CATEGORIES.includes(category)) return 1;
  return HAIR_LENGTHS.find((h) => h.id === p.hairLength)?.factor ?? 1;
}

export function serviceMinutes(p: Participant, category: ServiceCategoryId, offered?: ProService): number {
  const base = offered?.minutes ?? SERVICE_CATEGORIES.find((c) => c.id === category)?.baseMinutes ?? 45;
  return Math.round((base * hairFactor(p, category)) / 5) * 5;
}

// Masajes y spa van primero: el aceite arruina maquillaje y peinado si se hace después.
const ORDER: Record<string, number> = { 'Masajes y spa': -1, Maquillaje: 0, 'Cejas y pestañas': 1, Peluquería: 2, Barbería: 2, Uñas: 3 };

function orderOf(category: ServiceCategoryId): number {
  const group = SERVICE_CATEGORIES.find((c) => c.id === category)?.group ?? 'Maquillaje';
  return ORDER[group] ?? 0;
}

export function isBride(p: Participant): boolean {
  return p.label.toLowerCase().startsWith('novia') || p.services.some((s) => s === 'makeup_bridal' || s === 'hair_bridal');
}

export interface PlanResult {
  lanes: ScheduleLane[];
  /** Minutos de trabajo desde el inicio hasta que la última termina. */
  makespan: number;
  startMin: number;
  arrivalMin: number;
  endMin: number;
}

/**
 * @param readyByMin minutos desde medianoche en que todas deben estar listas
 * @param teamSize personas del equipo trabajando en paralelo (>= 1)
 */
export function planSchedule(
  participants: Participant[],
  services: ProService[],
  readyByMin: number,
  teamSize: number,
): PlanResult {
  const lanesCount = Math.max(1, Math.floor(teamSize));
  const jobs = participants.map((p) => {
    const items = [...p.services]
      .sort((a, b) => orderOf(a) - orderOf(b))
      .map((category) => ({ category, minutes: serviceMinutes(p, category, services.find((s) => s.category === category)) }));
    return { p, items, total: items.reduce((s, i) => s + i.minutes, 0), bride: isBride(p) };
  });

  // Las novias al final: se asignan primero (programamos hacia atrás desde readyBy).
  jobs.sort((a, b) => Number(b.bride) - Number(a.bride) || b.total - a.total);

  // Cada carril acumula tiempo hacia atrás desde el final.
  const back = Array.from({ length: lanesCount }, () => 0);
  const lanes: ScheduleLane[] = Array.from({ length: lanesCount }, (_, i) => ({ worker: i + 1, slots: [] }));
  const endWork = readyByMin - FINAL_BUFFER_MINUTES;

  for (const job of jobs) {
    let lane = 0;
    for (let i = 1; i < lanesCount; i++) if ((back[i] ?? 0) < (back[lane] ?? 0)) lane = i;
    const finish = endWork - (back[lane] ?? 0);
    let cursor = finish - job.total;
    for (const item of job.items) {
      lanes[lane]!.slots.push({
        participantId: job.p.id,
        label: job.p.label,
        category: item.category,
        startMin: cursor,
        endMin: cursor + item.minutes,
      });
      cursor += item.minutes;
    }
    back[lane] = (back[lane] ?? 0) + job.total;
  }

  for (const l of lanes) l.slots.sort((a, b) => a.startMin - b.startMin);
  const makespan = Math.max(0, ...back);
  const startMin = endWork - makespan;
  return {
    lanes: lanes.filter((l) => l.slots.length > 0),
    makespan,
    startMin,
    arrivalMin: startMin - SETUP_MINUTES,
    endMin: readyByMin,
  };
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function fmtMinutes(min: number): string {
  const day = Math.floor(min / 1440);
  const m = ((min % 1440) + 1440) % 1440;
  const s = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return day < 0 ? `${s} (día anterior)` : s;
}
