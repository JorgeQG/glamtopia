import type { RegionId } from '@/lib/domain/catalog';
import type { RegionMap } from './types';

/** Con qué zona abre cada mapa. Los contornos pesan ~50 kB por región: se cargan al abrirla. */
export const REGION_MAPS: Record<RegionId, { short: string; urbanName: string; load: () => Promise<RegionMap> }> = {
  metropolitana: { short: 'Metropolitana', urbanName: 'Gran Santiago', load: () => import('./geo/metropolitana').then((m) => m.METROPOLITANA_MAP) },
  valparaiso: { short: 'Valparaíso', urbanName: 'Gran Valparaíso', load: () => import('./geo/valparaiso').then((m) => m.VALPARAISO_MAP) },
};
