/**
 * "Armar un servicio". En Eatopía el chef arma un menú (tiempos, alérgenos,
 * comensales, cocina). Aquí la profesional arma una atención a una persona:
 * paso a paso con minutos, para qué piel o pelo sirve, adicionales, productos
 * que pueden dar alergia, precio por grupo y cuidados antes y después.
 *
 * El precio se calcula igual en `create_event` (migración 0006).
 */
import { HAIR_CATEGORIES, SERVICE_CATEGORIES, type HairLength, type ServiceCategoryId, type SpaceNeed } from './catalog';
import type { Participant, ProService, ServiceDetails, ServiceStep } from './types';

export const DEFAULT_HAIR_PCT = { medium: 15, long: 30, extra_long: 50 } as const;

export const LIMITS = {
  name: 40, includes: 160, photos: 5, steps: 8, extras: 6, tiers: 3, styles: 4, minMinutes: 10, maxMinutes: 240, maxHairPct: 150, minPrice: 1000, maxPrice: 2_000_000,
} as const;

const EMPTY: ServiceDetails = {
  photoIds: [], occasions: [], styles: [], suitedFor: [], steps: [], extras: [], contains: [], productTags: [],
  needs: null, minPeople: 1, tiers: [], hairPct: { ...DEFAULT_HAIR_PCT }, prep: '', aftercare: '',
};

export function detailsOf(s: ProService | undefined): ServiceDetails {
  return { ...EMPTY, ...s?.details, hairPct: { ...DEFAULT_HAIR_PCT, ...s?.details?.hairPct } };
}

export const OCCASIONS = ['Matrimonio', 'Fiesta o graduación', 'Fotos o video', 'Trabajo o evento de empresa', 'Día a día'] as const;
export const PRODUCT_TAGS = ['Vegano', 'Libre de crueldad', 'Hipoalergénico', 'Sin fragancia'] as const;

type Group = (typeof SERVICE_CATEGORIES)[number]['group'];

interface GroupOptions {
  styles: readonly string[];
  suitedLabel: string;
  suitedFor: readonly string[];
  contains: readonly string[];
}

/** Las opciones cambian con el rubro: a una manicurista no se le pregunta por el tipo de piel. */
export const GROUP_OPTIONS: Record<Group, GroupOptions> = {
  Maquillaje: {
    styles: ['Natural', 'Glam', 'HD para cámara', 'Aerógrafo', 'Piel luminosa', 'Mate', 'Ahumado', 'Artístico'],
    suitedLabel: 'Tipos de piel',
    suitedFor: ['Normal', 'Seca', 'Mixta', 'Grasa', 'Sensible', 'Madura', 'Con acné', 'Tonos oscuros'],
    contains: ['Látex', 'Pegamento de pestañas', 'Fragancia', 'Parabenos', 'Aceite de frutos secos', 'Lanolina'],
  },
  Peluquería: {
    styles: ['Recogido', 'Semirecogido', 'Suelto con ondas', 'Liso', 'Trenzas', 'Con velo o tocado', 'Con volumen'],
    suitedLabel: 'Tipos de pelo',
    suitedFor: ['Liso', 'Ondulado', 'Rizado', 'Afro', 'Fino', 'Grueso', 'Teñido o decolorado', 'Con extensiones'],
    contains: ['Fragancia', 'Sulfatos', 'Siliconas', 'Laca en aerosol', 'Aceite de frutos secos', 'Proteína de trigo'],
  },
  Barbería: {
    styles: ['Degradado', 'Clásico', 'Con navaja', 'Con tijera', 'Diseño de barba', 'Toalla caliente'],
    suitedLabel: 'Pelo y barba',
    suitedFor: ['Liso', 'Rizado', 'Afro', 'Barba corta', 'Barba larga', 'Piel sensible'],
    contains: ['Fragancia', 'Alcohol', 'Mentol', 'Aceite de frutos secos'],
  },
  Uñas: {
    styles: ['Esmalte tradicional', 'Permanente', 'Gel', 'Francesa', 'Nail art', 'Rusa (sin remojo)', 'Extensiones'],
    suitedLabel: 'Tipos de uñas',
    suitedFor: ['Naturales', 'Frágiles', 'Con retiro previo', 'Con extensiones', 'Uñas de niña'],
    contains: ['Acrilatos', 'Acetona', 'Formaldehído', 'Tolueno', 'Fragancia'],
  },
  'Cejas y pestañas': {
    styles: ['Pinza', 'Hilo', 'Cera', 'Henna', 'Laminado', 'Lifting', 'Pelo a pelo', 'Tira'],
    suitedLabel: 'Para quién sirve',
    suitedFor: ['Piel sensible', 'Usa lentes de contacto', 'Pestañas cortas', 'Cejas poco pobladas', 'Primera vez'],
    contains: ['Pegamento de pestañas', 'Látex', 'Henna', 'Tinte (PPD)', 'Cera de abeja'],
  },
  'Masajes y spa': {
    styles: ['Relajación', 'Descontracturante', 'Piedras calientes', 'Aromaterapia', 'Drenaje', 'Reflexología'],
    suitedLabel: 'Para quién sirve',
    suitedFor: ['Tensión de cuello y espalda', 'Embarazo (desde el 4.º mes)', 'Adulto mayor', 'Deportistas', 'Primera vez'],
    contains: ['Aceites esenciales', 'Aceite de frutos secos', 'Fragancia', 'Mentol'],
  },
};

export function groupOf(category: ServiceCategoryId): Group {
  return SERVICE_CATEGORIES.find((c) => c.id === category)!.group;
}

/** Reparto del tiempo de cada rubro; la profesional lo ajusta. Los pesos suman 1. */
const STEP_WEIGHTS: Record<Group, readonly [string, number][]> = {
  Maquillaje: [['Preparación de la piel', 0.2], ['Base y correcciones', 0.3], ['Ojos y cejas', 0.3], ['Labios y fijación', 0.2]],
  Peluquería: [['Preparación y protector térmico', 0.2], ['Secado y forma', 0.3], ['Armado del peinado', 0.4], ['Fijación', 0.1]],
  Barbería: [['Conversar el estilo', 0.1], ['Corte', 0.5], ['Perfilado y barba', 0.3], ['Terminación', 0.1]],
  Uñas: [['Limpieza y retiro', 0.2], ['Limado y cutículas', 0.3], ['Esmaltado', 0.4], ['Secado y aceite', 0.1]],
  'Cejas y pestañas': [['Diseño', 0.25], ['Aplicación', 0.6], ['Terminación', 0.15]],
  'Masajes y spa': [['Montaje de la camilla', 0.1], ['Masaje', 0.8], ['Descanso e hidratación', 0.1]],
};

const GROUP_NEEDS: Record<Group, SpaceNeed[]> = {
  Maquillaje: ['natural_light', 'chair', 'table'],
  Peluquería: ['outlets', 'chair', 'table'],
  Barbería: ['outlets', 'chair', 'natural_light'],
  Uñas: ['table', 'natural_light', 'outlets'],
  'Cejas y pestañas': ['natural_light', 'chair'],
  'Masajes y spa': [],
};

const GROUP_PREP: Record<Group, { prep: string; aftercare: string }> = {
  Maquillaje: { prep: 'Cara limpia, sin crema con brillo. Avisa si usaste ácidos o retinol esa semana.', aftercare: 'Desmaquilla con aceite o bálsamo antes de dormir.' },
  Peluquería: { prep: 'Pelo lavado el día anterior y completamente seco, sin crema.', aftercare: 'Retira horquillas y laca con cuidado; lava al día siguiente.' },
  Barbería: { prep: 'Pelo y barba limpios. Trae una foto del estilo que te gusta.', aftercare: 'Hidrata la piel y evita el sol directo ese día.' },
  Uñas: { prep: 'Avisa si traes esmalte permanente o acrílico para sumar el retiro.', aftercare: 'Usa guantes para lavar y aceite de cutículas cada noche.' },
  'Cejas y pestañas': { prep: 'Ojos sin maquillaje ni lentes de contacto.', aftercare: 'No mojes la zona durante 24 horas.' },
  'Masajes y spa': { prep: 'Come liviano y avisa de lesiones, embarazo o medicamentos.', aftercare: 'Toma agua y evita el ejercicio intenso ese día.' },
};

/** Pasos que suman exactamente `minutes`, en múltiplos de 5 salvo el más largo, que ajusta. */
export function suggestedSteps(category: ServiceCategoryId, minutes: number): ServiceStep[] {
  const weights = STEP_WEIGHTS[groupOf(category)];
  const steps = weights.map(([name, w]) => ({ name, minutes: Math.max(5, Math.round((minutes * w) / 5) * 5) }));
  const longest = steps.reduce((a, b) => (b.minutes > a.minutes ? b : a));
  longest.minutes += minutes - stepMinutes(steps);
  return longest.minutes >= 5 ? steps : [{ name: 'Servicio completo', minutes }];
}

export function stepMinutes(steps: readonly ServiceStep[]): number {
  return steps.reduce((s, x) => s + x.minutes, 0);
}

/** Un servicio nuevo parte con una ficha sugerida para su rubro, en pausa. */
export function newService(category: ServiceCategoryId): ProService {
  const c = SERVICE_CATEGORIES.find((x) => x.id === category)!;
  return {
    id: `nuevo-${category}`, category, name: c.label.slice(0, LIMITS.name), pricePerPersonClp: 30_000, minutes: c.baseMinutes, includes: '', published: false,
    details: { ...detailsOf(undefined), steps: suggestedSteps(category, c.baseMinutes), needs: [...GROUP_NEEDS[c.group]], ...GROUP_PREP[c.group] },
  };
}

// ───────────────────────── Precio y tiempo ─────────────────────────

export function hairPriceFactor(length: HairLength, category: ServiceCategoryId, svc?: ProService): number {
  if (!HAIR_CATEGORIES.includes(category) || length === 'short') return 1;
  return 1 + detailsOf(svc).hairPct[length] / 100;
}

/** Precio por persona cuando `people` personas del evento toman este servicio. */
export function unitPrice(svc: ProService, people: number): number {
  const tier = [...detailsOf(svc).tiers].sort((a, b) => b.from - a.from).find((t) => people >= t.from);
  return tier?.priceClp ?? svc.pricePerPersonClp;
}

/** Los adicionales de este servicio que eligió la persona. */
export function chosenExtras(svc: ProService | undefined, p: Participant) {
  if (!svc || !p.extras?.length) return [];
  return detailsOf(svc).extras.filter((e) => p.extras!.includes(e.id));
}

/** De lo que falta en el lugar, lo que de verdad usan los servicios pedidos. */
export function relevantMissing(missing: readonly SpaceNeed[], services: readonly ProService[]): SpaceNeed[] {
  const all = services.map((s) => detailsOf(s).needs);
  if (all.some((n) => n === null)) return [...missing];
  return missing.filter((m) => all.some((n) => n!.includes(m)));
}

// ───────────────────────── Revisión ─────────────────────────

/** Errores que impiden guardar. */
export function serviceErrors(s: ProService): Partial<Record<'name' | 'price' | 'minutes' | 'steps' | 'extras' | 'tiers' | 'hair', string>> {
  const d = detailsOf(s);
  const e: ReturnType<typeof serviceErrors> = {};
  const badPrice = (n: number) => n < LIMITS.minPrice || n > LIMITS.maxPrice;
  if (s.name.trim().length < 3) e.name = 'Escribe un nombre de al menos 3 letras.';
  if (badPrice(s.pricePerPersonClp)) e.price = 'El precio va entre $1.000 y $2.000.000.';
  if (s.minutes < LIMITS.minMinutes || s.minutes > LIMITS.maxMinutes) e.minutes = `La duración va entre ${LIMITS.minMinutes} y ${LIMITS.maxMinutes} minutos.`;
  if (d.steps.some((x) => !x.name.trim() || x.minutes < 1)) e.steps = 'Cada paso necesita nombre y minutos.';
  if (d.extras.some((x) => !x.name.trim() || x.priceClp < 0 || x.priceClp > LIMITS.maxPrice || x.minutes > 120)) e.extras = 'Cada adicional necesita nombre, y hasta 120 minutos.';
  const froms = d.tiers.map((t) => t.from);
  if (d.tiers.some((t) => t.from < 2 || badPrice(t.priceClp)) || new Set(froms).size !== froms.length) e.tiers = 'Cada tramo parte en una cantidad distinta (desde 2) y tiene precio.';
  if (Object.values(d.hairPct).some((x) => x < 0 || x > LIMITS.maxHairPct)) e.hair = `El recargo va entre 0% y ${LIMITS.maxHairPct}%.`;
  return e;
}

/** Lo que falta para publicar un servicio nuevo. */
export function publishMissing(s: ProService): string[] {
  const d = detailsOf(s);
  return [
    ...(Object.keys(serviceErrors(s)).length ? ['corregir lo marcado'] : []),
    ...(d.photoIds.length ? [] : ['una foto']),
    ...(s.includes.trim().length >= 10 ? [] : ['qué incluye']),
    ...(d.occasions.length ? [] : ['una ocasión']),
    ...(d.steps.length ? [] : ['un paso']),
  ];
}

/** La ficha lista para editar: lo que falte parte con la sugerencia del rubro. */
export function editable(s: ProService): ProService & { details: ServiceDetails } {
  const d = detailsOf(s);
  const g = groupOf(s.category);
  return { ...s, details: { ...d, steps: d.steps.length ? d.steps : suggestedSteps(s.category, s.minutes), needs: d.needs ?? [...GROUP_NEEDS[g]] } };
}
