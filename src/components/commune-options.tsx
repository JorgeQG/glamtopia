import { COMMUNE_REGIONS } from '@/lib/domain/catalog';

/** Opciones de comuna agrupadas por región, para un <select>. */
export function CommuneOptions() {
  return COMMUNE_REGIONS.map((r) => (
    <optgroup key={r.id} label={r.label}>
      {r.communes.map((c) => <option key={c} value={c}>{c}</option>)}
    </optgroup>
  ));
}
