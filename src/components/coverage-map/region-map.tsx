'use client';

import { useEffect, useState, type ComponentProps } from 'react';
import { COMMUNE_REGIONS, type Commune, type RegionId } from '@/lib/domain/catalog';
import { CommuneMap } from './commune-map';
import { REGION_MAPS } from './regions';
import type { RegionMap as Geo } from './types';

export const regionOf = (c: Commune): RegionId => COMMUNE_REGIONS.find((r) => (r.communes as readonly string[]).includes(c))!.id;

/** Pestañas de región (con cuántas comunas hay marcadas) y el mapa de la elegida. */
export function RegionMap({ covered, region, onRegion, only, ...map }: {
  covered: readonly Commune[];
  region: RegionId;
  onRegion: (r: RegionId) => void;
  /** Regiones que se ofrecen; por defecto todas. */
  only?: readonly RegionId[];
} & Pick<ComponentProps<typeof CommuneMap>, 'paintOf' | 'onPick' | 'describe' | 'caption'>) {
  const [geo, setGeo] = useState<{ id: RegionId; map: Geo } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setFailed(false);
    REGION_MAPS[region].load().then((m) => alive && setGeo({ id: region, map: m }), () => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [region, attempt]);
  const regions = COMMUNE_REGIONS.filter((r) => !only || only.includes(r.id));
  return (
    <div>
      {regions.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Región">
          {regions.map((r) => {
            const n = covered.filter((c) => regionOf(c) === r.id).length;
            return (
              <button type="button" key={r.id} className="chip !min-h-11" aria-pressed={region === r.id} onClick={() => onRegion(r.id)}>
                {REGION_MAPS[r.id].short} ({n})
              </button>
            );
          })}
        </div>
      )}
      {failed ? (
        <div role="alert" className="flex aspect-square flex-col items-center justify-center gap-2 rounded-[var(--radius-box)] bg-page p-4 text-center text-sm">
          <p>No pudimos cargar el mapa.</p>
          <button type="button" className="link min-h-11 font-semibold" onClick={() => setAttempt(attempt + 1)}>Cargar de nuevo</button>
        </div>
      ) : geo?.id === region ? (
        <CommuneMap map={geo.map} urbanName={REGION_MAPS[region].urbanName} {...map} />
      ) : (
        <div role="status" className="flex aspect-square items-center justify-center rounded-[var(--radius-box)] bg-page text-sm text-ink-soft">Cargando el mapa…</div>
      )}
    </div>
  );
}
