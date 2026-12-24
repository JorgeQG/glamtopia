'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import { ListingCard } from '@/components/cards';
import { Button, Container, Crumbs, Empty, LinkButton, Loading } from '@/components/ui';
import { CommuneOptions } from '@/components/commune-options';
import { CATEGORY_GROUPS, SERVICE_CATEGORIES, VENUE_TYPES, type Commune, type ServiceCategoryId, type VenueType } from '@/lib/domain/catalog';
import { filterListings, SORTS, type ListingFilter, type SortId } from '@/lib/domain/listings';
import { clp } from '@/lib/domain/pricing';
import { useStore } from '@/lib/store';

const PRICE_CAPS = [20000, 40000, 60000, 90000];

function readFilter(sp: URLSearchParams): ListingFilter {
  const num = (k: string) => (sp.get(k) ? Number(sp.get(k)) : undefined);
  return {
    text: sp.get('q') ?? undefined,
    group: sp.get('g') ?? undefined,
    category: (sp.get('cat') as ServiceCategoryId) ?? undefined,
    commune: (sp.get('comuna') as Commune) ?? undefined,
    venueType: (sp.get('lugar') as VenueType) ?? undefined,
    maxPrice: num('max'),
    minRating: num('estrellas'),
    team: sp.get('equipo') === '1',
    trial: sp.get('prueba') === '1',
    sort: (sp.get('orden') as SortId) ?? 'relevance',
  };
}

function Filters({ f, set }: { f: ListingFilter; set: (k: string, v: string | null) => void }) {
  const opt = (key: string, value: string, label: string, on: boolean) => (
    <li key={value}>
      <button className={`min-h-9 w-full text-left text-sm ${on ? 'font-semibold text-brand-dark' : 'text-ink hover:text-brand-dark'}`} aria-pressed={on} onClick={() => set(key, on ? null : value)}>
        {label}
      </button>
    </li>
  );
  return (
    <div className="space-y-5">
      <section>
        <h3 className="mb-1 text-sm font-semibold">Categoría</h3>
        <ul>{CATEGORY_GROUPS.map((g) => opt('g', g, g, f.group === g))}</ul>
      </section>
      {f.group && (
        <section>
          <h3 className="mb-1 text-sm font-semibold">Servicio</h3>
          <ul>{SERVICE_CATEGORIES.filter((c) => c.group === f.group).map((c) => opt('cat', c.id, c.label, f.category === c.id))}</ul>
        </section>
      )}
      <section>
        <h3 className="mb-1 text-sm font-semibold">Dónde se preparan</h3>
        <ul>{VENUE_TYPES.map((v) => opt('lugar', v.id, v.label, f.venueType === v.id))}</ul>
      </section>
      <section>
        <label htmlFor="f-comuna" className="mb-1 block text-sm font-semibold">
          Va a la comuna
        </label>
        <select id="f-comuna" className="field" value={f.commune ?? ''} onChange={(e) => set('comuna', e.target.value || null)}>
          <option value="">Cualquiera</option>
          <CommuneOptions />
        </select>
      </section>
      <section>
        <h3 className="mb-1 text-sm font-semibold">Precio por persona</h3>
        <ul>{PRICE_CAPS.map((p) => opt('max', String(p), `Hasta ${clp(p)}`, f.maxPrice === p))}</ul>
      </section>
      <section>
        <h3 className="mb-1 text-sm font-semibold">Calificación</h3>
        <ul>{[4.5, 4].map((r) => opt('estrellas', String(r), `${r.toString().replace('.', ',')} estrellas o más`, f.minRating === r))}</ul>
      </section>
      <section className="space-y-2">
        <label className="flex min-h-9 items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={!!f.team} onChange={(e) => set('equipo', e.target.checked ? '1' : null)} />
          Va con equipo (grupos grandes)
        </label>
        <label className="flex min-h-9 items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={!!f.trial} onChange={(e) => set('prueba', e.target.checked ? '1' : null)} />
          Hace prueba de novia
        </label>
      </section>
    </div>
  );
}

function Results() {
  const { state, ready } = useStore();
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [sheet, setSheet] = useState(false);
  const openBtn = useRef<HTMLButtonElement>(null);
  const f = readFilter(sp);
  const results = useMemo(() => filterListings(state.pros, f), [state.pros, sp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (setSheet(false), openBtn.current?.focus());
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheet]);

  const set = (k: string, v: string | null) => {
    const next = new URLSearchParams(sp.toString());
    if (v === null) next.delete(k);
    else next.set(k, v);
    if (k === 'g') next.delete('cat');
    router.replace(`${path}?${next.toString()}`, { scroll: false });
  };

  if (!ready) return <Loading label="Buscando servicios…" />;

  const applied: { k: string; label: string }[] = [
    f.text && { k: 'q', label: `“${f.text}”` },
    f.group && { k: 'g', label: f.group },
    f.category && { k: 'cat', label: SERVICE_CATEGORIES.find((c) => c.id === f.category)?.label ?? '' },
    f.venueType && { k: 'lugar', label: VENUE_TYPES.find((v) => v.id === f.venueType)?.label ?? '' },
    f.commune && { k: 'comuna', label: `Va a ${f.commune}` },
    f.maxPrice && { k: 'max', label: `Hasta ${clp(f.maxPrice)}` },
    f.minRating && { k: 'estrellas', label: `${f.minRating}+ estrellas` },
    f.team && { k: 'equipo', label: 'Con equipo' },
    f.trial && { k: 'prueba', label: 'Con prueba' },
  ].filter(Boolean) as { k: string; label: string }[];

  const title = f.text ? `Resultados para “${f.text}”` : f.group ?? 'Todos los servicios';
  const commune = f.commune ?? state.draft?.commune;

  return (
    <Container className="pb-6">
      <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Buscar', href: '/buscar' }, ...(f.group ? [{ label: f.group }] : [])]} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="hidden md:block">
          <h1 className="text-2xl font-semibold leading-tight">{title}</h1>
          <p className="mb-4 text-sm text-ink-soft">{results.length} {results.length === 1 ? 'resultado' : 'resultados'}</p>
          <Filters f={f} set={set} />
        </aside>

        <div>
          <div className="mb-3 md:hidden">
            <h1 className="text-xl font-semibold">{title}</h1>
            <p className="text-sm text-ink-soft">{results.length} resultados</p>
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button ref={openBtn} className="chip md:hidden" aria-expanded={sheet} onClick={() => setSheet(true)}>
              <SlidersHorizontal aria-hidden="true" className="h-4 w-4" /> Filtrar{applied.length ? ` (${applied.length})` : ''}
            </button>
            {applied.map((a) => (
              <button key={a.k} className="chip" onClick={() => set(a.k, null)} aria-label={`Quitar filtro ${a.label}`}>
                {a.label} <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              <label htmlFor="orden" className="text-sm text-ink-soft">
                Ordenar
              </label>
              <select id="orden" className="field !w-auto !min-h-10 !py-1 text-sm" value={f.sort} onChange={(e) => set('orden', e.target.value === 'relevance' ? null : e.target.value)}>
                {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
          </div>

          {state.draft ? (
            <p className="mb-3 rounded-[var(--radius-box)] bg-white p-3 text-sm">
              Tienes un evento armado en {state.draft.commune}.{' '}
              <a href="/evento" className="link font-semibold">
                Ver quién puede atenderlo completo
              </a>
            </p>
          ) : null}

          {results.length === 0 ? (
            <Empty title="No hay servicios con esos filtros" action={<Button variant="outline" onClick={() => router.replace(path)}>Quitar todos los filtros</Button>}>
              Prueba con menos filtros, otra comuna o busca por el nombre del servicio (por ejemplo “ondas”).
            </Empty>
          ) : (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
              {results.map((l, i) => (
                <ListingCard key={l.pro.id + l.service.id} listing={l} commune={commune} priority={i < 2} />
              ))}
            </div>
          )}
        </div>
      </div>

      {sheet && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filtros">
          <button aria-label="Cerrar filtros" className="absolute inset-0 bg-black/40" onClick={() => setSheet(false)} />
          <div className="sheet absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-lg font-semibold">Filtrar</p>
              <button autoFocus aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded hover:bg-page" onClick={() => setSheet(false)}>
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <Filters f={f} set={set} />
            <Button className="sticky bottom-0 mt-4 w-full" onClick={() => setSheet(false)}>
              Ver {results.length} resultados
            </Button>
          </div>
        </div>
      )}
      {results.length > 0 && !state.draft && (
        <div className="mt-6 box flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">¿Son varias personas? Arma tu evento y te decimos quién llega a tiempo para todas, con el precio total.</p>
          <LinkButton href="/evento" variant="secondary">Armar mi evento</LinkButton>
        </div>
      )}
    </Container>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<Loading label="Buscando servicios…" />}>
      <Results />
    </Suspense>
  );
}
