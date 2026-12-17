/**
 * Listado de servicios (la "vitrina"): cada servicio publicado de cada
 * profesional verificada es una publicación, como un producto en una tienda.
 * Los filtros y el orden son funciones puras para que la página solo pinte.
 */
import { categoryLabel, SERVICE_CATEGORIES, type Commune, type ServiceCategoryId, type VenueType } from './catalog';
import { listingScore } from './pricing';
import type { Pro, ProService } from './types';

export interface Listing {
  pro: Pro;
  service: ProService;
}

export const SORTS = [
  { id: 'relevance', label: 'Más relevantes' },
  { id: 'price_asc', label: 'Menor precio' },
  { id: 'price_desc', label: 'Mayor precio' },
  { id: 'rating', label: 'Mejor calificadas' },
] as const;
export type SortId = (typeof SORTS)[number]['id'];

export interface ListingFilter {
  text?: string;
  group?: string;
  category?: ServiceCategoryId;
  commune?: Commune;
  venueType?: VenueType;
  maxPrice?: number;
  minRating?: number;
  team?: boolean;
  trial?: boolean;
  sort?: SortId;
}

export function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

export function isListed(pro: Pro): boolean {
  return pro.verification === 'verified' && !pro.suspended;
}

export function matchesText(l: Listing, text: string): boolean {
  const words = normalize(text).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const group = SERVICE_CATEGORIES.find((c) => c.id === l.service.category)?.group ?? '';
  const hay = normalize([l.service.name, categoryLabel(l.service.category), group, l.pro.name, l.pro.headline, ...l.pro.specialties].join(' '));
  return words.every((w) => hay.includes(w));
}

export function allListings(pros: Pro[]): Listing[] {
  return pros.filter(isListed).flatMap((pro) => pro.services.filter((s) => s.published).map((service) => ({ pro, service })));
}

export function filterListings(pros: Pro[], f: ListingFilter): Listing[] {
  const out = allListings(pros).filter((l) => {
    if (f.text && !matchesText(l, f.text)) return false;
    if (f.category && l.service.category !== f.category) return false;
    if (f.group && SERVICE_CATEGORIES.find((c) => c.id === l.service.category)?.group !== f.group) return false;
    if (f.commune && l.pro.coverage[f.commune] === undefined) return false;
    if (f.venueType && !l.pro.venueTypes.includes(f.venueType)) return false;
    if (f.maxPrice !== undefined && l.service.pricePerPersonClp > f.maxPrice) return false;
    if (f.minRating !== undefined && (l.pro.rating ?? 0) < f.minRating) return false;
    if (f.team && l.pro.teamSize < 2) return false;
    if (f.trial && !l.pro.trial.offered) return false;
    return true;
  });
  const sort = f.sort ?? 'relevance';
  const cmp: Record<SortId, (a: Listing, b: Listing) => number> = {
    relevance: (a, b) => listingScore(b.pro.rating, b.pro.commissionRate) - listingScore(a.pro.rating, a.pro.commissionRate),
    price_asc: (a, b) => a.service.pricePerPersonClp - b.service.pricePerPersonClp,
    price_desc: (a, b) => b.service.pricePerPersonClp - a.service.pricePerPersonClp,
    rating: (a, b) => (b.pro.rating ?? 0) - (a.pro.rating ?? 0),
  };
  return out.sort(cmp[sort]);
}

/** Desde qué precio por persona ofrece algo la profesional. */
export function fromPrice(pro: Pro): number | null {
  const prices = pro.services.filter((s) => s.published).map((s) => s.pricePerPersonClp);
  return prices.length ? Math.min(...prices) : null;
}
