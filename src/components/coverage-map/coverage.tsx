'use client';

import { useMemo, useState } from 'react';
import { Button, Field } from '@/components/ui';
import { CommuneOptions } from '@/components/commune-options';
import { COMMUNES, COMMUNE_REGIONS, type Commune, type RegionId } from '@/lib/domain/catalog';
import { clp } from '@/lib/domain/pricing';
import type { Pro } from '@/lib/domain/types';
import type { CommunePaint } from './commune-map';
import { RegionMap, regionOf } from './region-map';

type Coverage = Pro['coverage'];

const FREE: CommunePaint = { fill: '#00855a', ink: '#ffffff' };
/** Del rosa claro al oscuro: más oscuro, más caro llegar. */
const RAMP: CommunePaint[] = [
  { fill: '#f6cfdf', ink: '#1f1a1d' },
  { fill: '#e79bbb', ink: '#1f1a1d' },
  { fill: '#c9477f', ink: '#ffffff' },
  { fill: '#8e1a4a', ink: '#ffffff' },
  { fill: '#4d0b27', ink: '#ffffff' },
];

const covered = (cov: Coverage) => COMMUNES.filter((c) => cov[c] !== undefined);
const feeLabel = (n: number) => (n === 0 ? 'Sin costo' : clp(n));

/** Color de cada precio, ordenados de menor a mayor. */
function paints(prices: readonly number[]): Map<number, CommunePaint> {
  const paid = [...new Set(prices)].filter((p) => p > 0).sort((a, b) => a - b);
  const m = new Map<number, CommunePaint>([[0, FREE]]);
  paid.forEach((p, i) => m.set(p, RAMP[paid.length <= RAMP.length ? i : Math.floor((i * RAMP.length) / paid.length)]!));
  return m;
}

function Swatch({ paint }: { paint: CommunePaint }) {
  return <span aria-hidden="true" className="inline-block h-4 w-4 shrink-0 rounded border border-black/15" style={{ background: paint.fill }} />;
}

/** Panel: se elige un precio de traslado y se pintan las comunas que lo tienen. */
export function CoveragePainter({ coverage, onChange }: { coverage: Coverage; onChange: (c: Coverage) => void }) {
  const list = covered(coverage);
  const [region, setRegion] = useState<RegionId>(() => (list[0] ? regionOf(list[0]) : 'metropolitana'));
  const [added, setAdded] = useState<number[]>([]);
  const [brush, setBrush] = useState(0);
  const [amount, setAmount] = useState('');
  const [last, setLast] = useState<Commune | null>(null);
  const prices = [...new Set([0, ...list.map((c) => coverage[c]!), ...added])].sort((a, b) => a - b);
  const colors = paints(prices);
  const active = prices.includes(brush) ? brush : 0;
  const names = COMMUNE_REGIONS.find((r) => r.id === region)!.communes as readonly Commune[];
  const value = Number(amount);
  const valid = amount !== '' && value <= 200_000 && !prices.includes(value);

  const tap = (c: Commune) => {
    const next = { ...coverage };
    if (next[c] === active) delete next[c];
    else next[c] = active;
    setLast(c);
    onChange(next);
  };
  const describe = (c: Commune) => (coverage[c] === undefined ? 'no la cubres' : `traslado ${feeLabel(coverage[c]!).toLowerCase()}`);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <RegionMap
        covered={list}
        region={region}
        onRegion={setRegion}
        paintOf={(c) => (coverage[c] === undefined ? null : colors.get(coverage[c]!)!)}
        onPick={tap}
        describe={describe}
        caption={last ? <><strong className="text-ink">{last}</strong>: {describe(last)}</> : 'Toca una comuna para cubrirla con el precio elegido. Tócala otra vez para quitarla. En el teléfono, mueve el mapa con dos dedos.'}
      />
      <div className="space-y-4">
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Precio con que pintas</legend>
          <ul className="space-y-1">
            {prices.map((p) => {
              const at = list.filter((c) => coverage[c] === p);
              return (
                <li key={p}>
                  <label className={`flex min-h-11 items-start gap-2.5 rounded-[var(--radius-box)] border px-3 py-2.5 text-sm ${p === active ? 'border-brand bg-brand-soft' : 'border-line hover:border-brand'}`}>
                    <input type="radio" name="brush" className="mt-0.5 h-4 w-4 accent-[var(--color-brand)]" checked={p === active} onChange={() => setBrush(p)} />
                    <span className="mt-0.5"><Swatch paint={colors.get(p)!} /></span>
                    <span className="min-w-0">
                      <strong>{feeLabel(p)}</strong>
                      <span className="block text-ink-soft">{at.length ? at.join(', ') : 'Ninguna comuna todavía'}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
        <Field label="Otro precio de traslado" htmlFor="new-fee" hint={amount && prices.includes(value) ? 'Ese precio ya está en la lista.' : value > 200_000 ? 'El máximo es $200.000.' : undefined}>
          <input id="new-fee" className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 7))} placeholder="8000" />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" disabled={!valid} onClick={() => { setAdded([...added, value]); setBrush(value); setAmount(''); }}>
            Agregar precio
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!valid || !list.some((c) => coverage[c] === active)}
            onClick={() => {
              onChange(Object.fromEntries(list.map((c) => [c, coverage[c] === active ? value : coverage[c]])));
              setAdded(added.filter((x) => x !== active));
              setBrush(value);
              setAmount('');
            }}
          >
            Cambiar "{feeLabel(active)}" por este
          </Button>
        </div>
        <Field label="O elige la comuna por nombre" htmlFor="by-name">
          <select id="by-name" className="field" value="" onChange={(e) => { const c = e.target.value as Commune; setRegion(regionOf(c)); tap(c); }}>
            <option value="" disabled>Agregar o quitar una comuna</option>
            <CommuneOptions />
          </select>
        </Field>
        <div className="flex flex-wrap gap-x-4">
          <button type="button" className="link min-h-11 text-sm font-semibold" onClick={() => onChange({ ...Object.fromEntries(names.map((c) => [c, active])), ...coverage })}>
            Cubrir lo que falta de la región
          </button>
          <button type="button" className="link min-h-11 text-sm" onClick={() => onChange(Object.fromEntries(list.filter((c) => !names.includes(c)).map((c) => [c, coverage[c]])))}>
            Quitar toda la región
          </button>
        </div>
      </div>
    </div>
  );
}

/** Postulación: solo qué comunas, los precios se definen después. */
export function CommunePicker({ value, onToggle }: { value: readonly Commune[]; onToggle: (c: Commune) => void }) {
  const [region, setRegion] = useState<RegionId>('metropolitana');
  return (
    <RegionMap
      covered={value}
      region={region}
      onRegion={setRegion}
      paintOf={(c) => (value.includes(c) ? RAMP[2]! : null)}
      onPick={onToggle}
      describe={(c) => (value.includes(c) ? 'marcada' : 'sin marcar')}
      caption={value.length ? `Marcadas: ${value.join(', ')}` : 'Toca las comunas donde atiendes.'}
    />
  );
}

/** Ficha pública: dónde va y cuánto cobra por llegar. */
export function CoverageView({ coverage, highlight }: { coverage: Coverage; highlight?: Commune }) {
  const list = useMemo(() => covered(coverage), [coverage]);
  const regions = COMMUNE_REGIONS.map((r) => r.id).filter((id) => list.some((c) => regionOf(c) === id));
  const [region, setRegion] = useState<RegionId>(() => (highlight && coverage[highlight] !== undefined ? regionOf(highlight) : regions[0] ?? 'metropolitana'));
  if (!list.length) return <p className="text-sm text-ink-soft">Todavía no define las comunas donde atiende.</p>;
  const prices = [...new Set(list.map((c) => coverage[c]!))].sort((a, b) => a - b);
  const colors = paints(prices);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <RegionMap covered={list} only={regions} region={region} onRegion={setRegion} paintOf={(c) => (coverage[c] === undefined ? null : colors.get(coverage[c]!)!)} describe={() => ''} />
      <div>
        {highlight && (
          <p className="mb-3 rounded-[var(--radius-box)] bg-brand-soft p-3 text-sm">
            Tu evento es en <strong>{highlight}</strong>: {coverage[highlight] === undefined ? 'no llega a esa comuna.' : coverage[highlight] === 0 ? 'llega sin costo de traslado.' : `traslado ${clp(coverage[highlight]!)}.`}
          </p>
        )}
        <dl className="space-y-3 text-sm">
          {prices.map((p) => (
            <div key={p} className="flex gap-2.5">
              <span className="mt-0.5"><Swatch paint={colors.get(p)!} /></span>
              <div>
                <dt className={`font-semibold ${p === 0 ? 'text-ok' : ''}`}>{p === 0 ? 'Traslado sin costo' : `Traslado ${clp(p)}`}</dt>
                <dd className="text-ink-soft">{list.filter((c) => coverage[c] === p).join(', ')}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
