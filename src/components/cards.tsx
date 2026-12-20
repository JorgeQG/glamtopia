'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { venueLabel, type Commune } from '@/lib/domain/catalog';
import type { Listing } from '@/lib/domain/listings';
import { clp } from '@/lib/domain/pricing';
import type { Pro } from '@/lib/domain/types';
import { photoFor } from '@/lib/data/photos';
import { useStore } from '@/lib/store';
import { Photo, Stars } from './ui';

/** "Camila R."; las fichas de muestra lo dicen siempre. */
export const shortName = (name: string) => {
  const sample = name.includes('(muestra)');
  const [first, last] = name.replace('(muestra)', '').trim().split(/\s+/);
  return `${first}${last ? ` ${last[0]}.` : ''}${sample ? ' (muestra)' : ''}`;
};

export function FavoriteButton({ proId, className = '' }: { proId: string; className?: string }) {
  const { state, toggleFavorite } = useStore();
  const on = state.favorites.includes(proId);
  return (
    <button
      aria-pressed={on}
      aria-label={on ? 'Quitar de favoritos' : 'Guardar en favoritos'}
      onClick={(e) => {
        e.preventDefault();
        toggleFavorite(proId);
      }}
      className={`flex h-11 w-11 items-center justify-center rounded-full bg-white/95 shadow hover:bg-white ${className}`}
    >
      <Heart aria-hidden="true" className={`h-5 w-5 ${on ? 'fill-brand text-brand' : 'text-ink-soft'}`} />
    </button>
  );
}

/** Traslado a la comuna del evento: el dato que decide entre dos profesionales parecidas. */
export function TravelLine({ pro, commune }: { pro: Pro; commune?: Commune }) {
  if (!commune) return null;
  const fee = pro.coverage[commune];
  if (fee === undefined) return <p className="text-xs text-ink-soft">No atiende en {commune}</p>;
  if (fee === 0) return <p className="text-xs font-semibold text-ok">Traslado sin costo a {commune}</p>;
  return <p className="text-xs text-ink-soft">Traslado a {commune}: {clp(fee)}</p>;
}

/** Una publicación (un servicio de una profesional), como un producto en la vitrina. */
export function ListingCard({ listing, commune, priority = false }: { listing: Listing; commune?: Commune; priority?: boolean }) {
  const { pro, service } = listing;
  return (
    <article className="box lift relative flex flex-col overflow-hidden">
      <Link href={`/profesional/${pro.slug}?servicio=${service.category}`} className="flex flex-1 flex-col">
        <Photo src={photoFor(pro, service.category)} alt={`${service.name} por ${shortName(pro.name)}`} ratio="1 / 1" priority={priority} />
        <div className="flex flex-1 flex-col gap-1 border-t border-line p-3">
          <h3 className="line-clamp-2 text-sm text-ink">{service.name}</h3>
          <p className="text-xs text-ink-soft">por {shortName(pro.name)}</p>
          <Stars rating={pro.rating} count={pro.reviewCount} />
          <p className="price mt-1 text-2xl">{clp(service.pricePerPersonClp)}</p>
          <p className="-mt-1 text-xs text-ink-soft">por persona · {service.minutes} min</p>
          <TravelLine pro={pro} commune={commune} />
          {pro.teamSize > 1 && <p className="text-xs text-ink-soft">Va con equipo de {pro.teamSize}</p>}
        </div>
      </Link>
      <FavoriteButton proId={pro.id} className="absolute right-2 top-2" />
    </article>
  );
}

/** Tarjeta de profesional (favoritos, sugerencias del evento). */
export function ProCard({ pro, children }: { pro: Pro; children?: React.ReactNode }) {
  return (
    <article className="box lift relative flex flex-col overflow-hidden">
      <Link href={`/profesional/${pro.slug}`} className="flex flex-1 flex-col">
        <Photo src={photoFor(pro)} alt={`Trabajo de ${shortName(pro.name)}`} ratio="4 / 3" />
        <div className="flex flex-1 flex-col gap-1 border-t border-line p-3">
          <h3 className="font-semibold">{shortName(pro.name)}</h3>
          <p className="line-clamp-1 text-sm text-ink-soft">{pro.headline}</p>
          <Stars rating={pro.rating} count={pro.reviewCount} />
          <p className="text-xs text-ink-soft">{pro.venueTypes.map(venueLabel).join(' · ')}</p>
        </div>
      </Link>
      {children && <div className="border-t border-line p-3">{children}</div>}
      <FavoriteButton proId={pro.id} className="absolute right-2 top-2" />
    </article>
  );
}
