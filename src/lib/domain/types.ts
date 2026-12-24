import type { Commune, HairLength, ServiceCategoryId, SpaceNeed, VenueType } from './catalog';
import type { BookingStatus } from './booking-state';

export type Role = 'client' | 'pro' | 'admin';

export type VerificationStatus = 'draft' | 'in_review' | 'verified' | 'rejected';

/** Un servicio que la estilista ofrece, con precio y duración *por persona*. */
export interface ProService {
  id: string;
  category: ServiceCategoryId;
  name: string;
  pricePerPersonClp: number;
  minutes: number;
  /** Lo que incluye: productos, marcas, fijación, retoque, etc. */
  includes: string;
  published: boolean;
  /** La ficha completa del servicio; sin ella se usan los valores por defecto (ver service.ts). */
  details?: Partial<ServiceDetails>;
}

export interface ServiceStep {
  name: string;
  minutes: number;
}

/** Adicional que la clienta puede sumar a una persona. */
export interface ServiceExtra {
  id: string;
  name: string;
  priceClp: number;
  minutes: number;
}

/** Desde cuántas personas con este servicio rige otro precio por persona. */
export interface PriceTier {
  from: number;
  priceClp: number;
}

/**
 * Cómo se arma un servicio de cuidado personal. Ocupa el lugar de los tiempos,
 * alérgenos y tramos de comensales del menú de Eatopía.
 */
export interface ServiceDetails {
  /** Fotos del portafolio; la primera es la portada. */
  photoIds: string[];
  occasions: string[];
  /** Técnicas o acabados (natural, glam, recogido…). */
  styles: string[];
  /** Tipos de piel, pelo, uñas o cuerpo para los que sirve. */
  suitedFor: string[];
  steps: ServiceStep[];
  extras: ServiceExtra[];
  /** Lo que puede dar alergia. */
  contains: string[];
  /** Vegano, libre de crueldad, hipoalergénico. */
  productTags: string[];
  /** Lo que el servicio necesita del lugar; null = todo lo que falte se cobra (servicios sin ficha). */
  needs: SpaceNeed[] | null;
  /** Mínimo de personas con este servicio para ir. */
  minPeople: number;
  tiers: PriceTier[];
  /** Recargo por largo de pelo, en %. */
  hairPct: { medium: number; long: number; extra_long: number };
  /** Cómo llegar preparada. */
  prep: string;
  /** Cuidados después. */
  aftercare: string;
}

export interface PortfolioItem {
  id: string;
  caption: string;
  category: ServiceCategoryId;
  /** Ruta de la foto. En la demo, fotos de muestra generadas con IA. */
  src: string;
  /** El equipo revisó que la foto es de su autoría y tiene consentimiento. */
  approved: boolean;
}

export interface Pro {
  id: string;
  slug: string;
  name: string;
  /** Ficha ficticia de la demo: se puede mirar, pero no recibe reservas. */
  isSample?: boolean;
  headline: string;
  bio: string;
  homeCommune: Commune;
  yearsExperience: number;
  specialties: string[];
  brands: string[];
  verification: VerificationStatus;
  /** Documentos que el equipo revisa. */
  documents: { id: string; label: string; status: 'pending' | 'approved' | 'rejected' }[];
  services: ProService[];
  portfolio: PortfolioItem[];
  /** Comunas que cubre y cargo de traslado por comuna. */
  coverage: Partial<Record<Commune, number>>;
  venueTypes: VenueType[];
  /** Personas del equipo que trabajan en paralelo, contándola a ella (1 = trabaja sola). */
  teamSize: number;
  /** Máximo de personas que atiende en un evento. */
  maxPeople: number;
  /** Lo que trae del kit para suplir lo que el lugar no tiene. Precio 0 = gratis. */
  kit: Partial<Record<SpaceNeed, number>>;
  /** Horario de trabajo semanal (0 = domingo), en horas enteras de Santiago. */
  weeklyHours: Record<number, [number, number] | null>;
  minNoticeHours: number;
  /** Recargo por empezar antes de las 7:00 (novias de madrugada). */
  earlyStartSurchargePct: number;
  /** Prueba previa de novia: precio y si la exige para servicios de novia. */
  trial: { offered: boolean; priceClp: number; requiredForBridal: boolean };
  commissionRate: number;
  rating: number | null;
  reviewCount: number;
  penalties: { id: string; date: string; reason: string; kind: 'warning' | 'surcharge' | 'suspension' }[];
  suspended: boolean;
  phone: string;
  /** Días completos sin atención (YYYY-MM-DD): vacaciones, otro trabajo. */
  blockedDates: string[];
  /** Cuenta para recibir los pagos; el equipo la aprueba antes del primer pago. */
  bank: { holder: string; bank: string; account: string; status: 'pending' | 'approved' } | null;
  acceptedTermsAt: string | null;
}

export interface Question {
  id: string;
  proId: string;
  author: string;
  text: string;
  answer: string | null;
  createdAt: string;
  answeredAt: string | null;
}

export interface Message {
  id: string;
  bookingId: string;
  from: 'client' | 'pro' | 'team';
  text: string;
  at: string;
}

export interface AppNotification {
  id: string;
  to: 'client' | 'pro' | 'admin';
  /** Solo para la profesional: a cuál va dirigida. */
  proId?: string;
  text: string;
  href: string;
  at: string;
  read: boolean;
}

/** Una persona del evento y lo que necesita. */
export interface Participant {
  id: string;
  label: string;
  services: ServiceCategoryId[];
  hairLength: HairLength;
  /** Ids de los adicionales elegidos (cada uno es de un servicio de una profesional). */
  extras?: string[];
}

/** Lo que el cliente busca. Reemplaza dirección + comensales + cocina. */
export interface EventQuery {
  venueType: VenueType;
  commune: Commune;
  /** Fecha del evento, YYYY-MM-DD. */
  date: string;
  /** Hora en que TODAS deben estar listas, HH:MM. La estilista calcula hacia atrás. */
  readyBy: string;
  participants: Participant[];
  /** Lo que el lugar NO tiene. */
  missingSpace: SpaceNeed[];
  wantsTrial: boolean;
}

export interface VenueAccess {
  venueName: string;
  address: string;
  roomOrArea: string;
  onSiteContact: string;
  accessNotes: string;
}

export interface ScheduleLane {
  worker: number;
  slots: { participantId: string; label: string; category: ServiceCategoryId; startMin: number; endMin: number }[];
}

export interface PriceBreakdown {
  lines: { label: string; amountClp: number }[];
  servicesClp: number;
  travelClp: number;
  kitClp: number;
  trialClp: number;
  earlySurchargeClp: number;
  totalClp: number;
  netClp: number;
  commissionClp: number;
  proPayoutClp: number;
  depositClp: number;
  balanceClp: number;
}

export interface Booking {
  id: string;
  /** Reservas pagadas juntas (un evento con varias profesionales) comparten este id. */
  eventId: string;
  code: string;
  proId: string;
  clientId: string;
  clientName: string;
  status: BookingStatus;
  query: EventQuery;
  access: VenueAccess;
  /** Alergias, piel sensible, referencias. Solo la ve la estilista asignada. */
  beautyNotes: string;
  price: PriceBreakdown;
  commissionRate: number;
  /** Minutos desde medianoche: llegada (con montaje), inicio y fin. */
  arrivalMin: number;
  startMin: number;
  endMin: number;
  lanes: ScheduleLane[];
  createdAt: string;
  ackDeadline: string;
  depositPaid: boolean;
  balancePaid: boolean;
  trialDate: string | null;
  trialDone: boolean;
  proArrivedAt: string | null;
  refundRate: number | null;
  cancelledBy: 'client' | 'pro' | 'admin' | null;
  incident: Incident | null;
}

export type IncidentKind = 'allergic_reaction' | 'late_arrival' | 'no_show' | 'result_not_as_agreed' | 'damage';

export interface Incident {
  kind: IncidentKind;
  description: string;
  reportedAt: string;
  resolved: boolean;
  resolution: string | null;
}

export interface Review {
  id: string;
  bookingId: string;
  proId: string;
  author: string;
  rating: number;
  comment: string;
  /** El cliente puede subir la foto del resultado (con su consentimiento). */
  withPhoto: boolean;
  hidden: boolean;
  /** La profesional la reportó al equipo (no puede borrarla ni responderla). */
  reported?: boolean;
  createdAt: string;
}

/** Recinto aliado (hotel o centro de eventos). Entidad nueva, no existe en Eatopía. */
export interface Venue {
  id: string;
  name: string;
  type: VenueType;
  commune: Commune;
  accessRules: string;
  earliestAccess: string;
  partner: boolean;
}
