/**
 * Fichas completas para los servicios de los perfiles de muestra. Parten de la
 * sugerencia de cada rubro (newService) y suman lo propio de cada servicio.
 */
import type { ServiceCategoryId } from '../domain/catalog';
import { newService, suggestedSteps } from '../domain/service';
import type { ProService, ServiceDetails } from '../domain/types';

type Extra = [name: string, priceClp: number, minutes: number];
interface Sample {
  occasions: string[];
  styles: string[];
  suitedFor: string[];
  contains: string[];
  productTags?: string[];
  extras?: Extra[];
  /** [desde cuántas personas, descuento en %] */
  tiers?: [number, number][];
  minPeople?: number;
}

const BRIDAL = ['Matrimonio', 'Fotos o video'];
const PARTY = ['Matrimonio', 'Fiesta o graduación'];

const SAMPLES: Partial<Record<ServiceCategoryId, Sample>> = {
  makeup_bridal: { occasions: BRIDAL, styles: ['Natural', 'Piel luminosa', 'HD para cámara'], suitedFor: ['Normal', 'Seca', 'Mixta', 'Sensible', 'Madura'], contains: ['Pegamento de pestañas', 'Fragancia'], productTags: ['Libre de crueldad'], extras: [['Retoque antes de la fiesta', 35000, 20], ['Escote y hombros', 15000, 10]] },
  makeup_social: { occasions: PARTY, styles: ['Natural', 'Glam', 'Ahumado'], suitedFor: ['Normal', 'Mixta', 'Grasa', 'Madura', 'Tonos oscuros'], contains: ['Pegamento de pestañas'], productTags: ['Libre de crueldad'], extras: [['Pestañas pelo a pelo', 12000, 15], ['Piel con aerógrafo', 10000, 5]], tiers: [[4, 10], [8, 15]] },
  makeup_men: { occasions: ['Matrimonio', 'Fotos o video', 'Trabajo o evento de empresa'], styles: ['Natural', 'Mate'], suitedFor: ['Normal', 'Grasa', 'Con acné'], contains: ['Fragancia'] },
  makeup_fx: { occasions: ['Fotos o video', 'Fiesta o graduación'], styles: ['Artístico', 'Aerógrafo'], suitedFor: ['Normal', 'Mixta'], contains: ['Látex', 'Pegamento de pestañas'], extras: [['Prótesis de látex', 40000, 30]] },
  hair_styling: { occasions: PARTY, styles: ['Recogido', 'Semirecogido', 'Suelto con ondas'], suitedFor: ['Liso', 'Ondulado', 'Rizado', 'Fino'], contains: ['Laca en aerosol', 'Fragancia'], extras: [['Accesorio o flores', 8000, 5], ['Extensiones de clip', 25000, 20]], tiers: [[4, 10]] },
  hair_bridal: { occasions: BRIDAL, styles: ['Recogido', 'Semirecogido', 'Con velo o tocado'], suitedFor: ['Liso', 'Ondulado', 'Rizado', 'Con extensiones'], contains: ['Laca en aerosol'], extras: [['Cambio de peinado para la fiesta', 40000, 30]] },
  hair_blowout: { occasions: ['Fiesta o graduación', 'Día a día'], styles: ['Liso', 'Suelto con ondas', 'Con volumen'], suitedFor: ['Liso', 'Ondulado', 'Grueso', 'Teñido o decolorado'], contains: ['Siliconas', 'Fragancia'], extras: [['Mascarilla de hidratación', 9000, 10]] },
  hair_cut: { occasions: ['Día a día'], styles: ['Con volumen', 'Liso'], suitedFor: ['Liso', 'Ondulado', 'Rizado', 'Afro'], contains: ['Fragancia'], extras: [['Mascarilla de hidratación', 9000, 10]] },
  hair_kids: { occasions: PARTY, styles: ['Trenzas', 'Recogido'], suitedFor: ['Liso', 'Ondulado', 'Rizado'], contains: [], productTags: ['Hipoalergénico', 'Sin fragancia'], extras: [['Flores o cintas', 5000, 5]] },
  barber: { occasions: ['Matrimonio', 'Día a día'], styles: ['Degradado', 'Clásico', 'Toalla caliente'], suitedFor: ['Liso', 'Rizado', 'Barba corta', 'Barba larga'], contains: ['Mentol', 'Alcohol'], extras: [['Cejas', 5000, 5]], tiers: [[4, 12]] },
  barber_beard: { occasions: ['Matrimonio', 'Día a día'], styles: ['Toalla caliente', 'Con navaja', 'Diseño de barba'], suitedFor: ['Barba corta', 'Barba larga', 'Piel sensible'], contains: ['Aceite de frutos secos', 'Mentol'] },
  barber_groom: { occasions: BRIDAL, styles: ['Clásico', 'Con tijera', 'Toalla caliente'], suitedFor: ['Liso', 'Rizado', 'Barba corta'], contains: ['Alcohol'], extras: [['Limpieza facial corta', 15000, 20]] },
  nails_manicure: { occasions: ['Día a día', 'Matrimonio'], styles: ['Esmalte tradicional', 'Francesa'], suitedFor: ['Naturales', 'Frágiles'], contains: ['Acetona'], productTags: ['Vegano'], tiers: [[3, 10]] },
  nails_gel: { occasions: PARTY, styles: ['Permanente', 'Francesa', 'Nail art'], suitedFor: ['Naturales', 'Con retiro previo'], contains: ['Acrilatos', 'Acetona'], extras: [['Retiro de esmaltado anterior', 6000, 15], ['Diseño en dos uñas', 5000, 10]], tiers: [[3, 10]] },
  nails_pedicure: { occasions: ['Día a día', 'Matrimonio'], styles: ['Esmalte tradicional', 'Permanente'], suitedFor: ['Naturales', 'Frágiles'], contains: ['Acetona', 'Fragancia'], extras: [['Esmaltado permanente en pies', 7000, 10]] },
  brows: { occasions: ['Día a día', 'Fotos o video'], styles: ['Pinza', 'Laminado'], suitedFor: ['Piel sensible', 'Cejas poco pobladas', 'Primera vez'], contains: [] },
  lashes: { occasions: PARTY, styles: ['Pelo a pelo', 'Tira'], suitedFor: ['Pestañas cortas', 'Primera vez'], contains: ['Pegamento de pestañas', 'Látex'] },
  massage_relax: { occasions: ['Día a día', 'Matrimonio'], styles: ['Relajación', 'Aromaterapia'], suitedFor: ['Tensión de cuello y espalda', 'Adulto mayor', 'Primera vez'], contains: ['Aceites esenciales', 'Aceite de frutos secos'], productTags: ['Vegano'], extras: [['Piedras calientes', 10000, 15]] },
  massage_deep: { occasions: ['Día a día'], styles: ['Descontracturante'], suitedFor: ['Tensión de cuello y espalda', 'Deportistas'], contains: ['Mentol'], extras: [['Ventosas', 8000, 10]] },
  spa_party: { occasions: ['Fiesta o graduación', 'Matrimonio'], styles: ['Relajación', 'Aromaterapia'], suitedFor: ['Primera vez'], contains: ['Aceites esenciales', 'Fragancia'], tiers: [[6, 10]], minPeople: 3 },
};

/** Ficha completa de un servicio de muestra. `photoIds` se completa con las fotos guardadas en la base. */
export function sampleDetails(slug: string, s: ProService): ServiceDetails {
  const base = newService(s.category).details as ServiceDetails;
  const x = SAMPLES[s.category];
  const steps = suggestedSteps(s.category, s.minutes);
  if (!x) return { ...base, steps };
  return {
    ...base,
    steps,
    occasions: x.occasions,
    styles: x.styles,
    suitedFor: x.suitedFor,
    contains: x.contains,
    productTags: x.productTags ?? [],
    extras: (x.extras ?? []).map(([name, priceClp, minutes], i) => ({ id: `${slug}-${s.category}-${i + 1}`, name, priceClp, minutes })),
    tiers: (x.tiers ?? []).map(([from, off]) => ({ from, priceClp: Math.round((s.pricePerPersonClp * (1 - off / 100)) / 500) * 500 })),
    minPeople: x.minPeople ?? 1,
  };
}
