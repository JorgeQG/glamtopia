import type { ServiceCategoryId, VenueType } from '../domain/catalog';
import type { HairLength } from '../domain/catalog';

/** Plantillas de evento: las personas y servicios más comunes de cada tipo. Se ajustan después. */
export const EVENT_TEMPLATES: {
  id: string;
  label: string;
  summary: string;
  venueType: VenueType;
  readyBy: string;
  people: { label: string; services: ServiceCategoryId[]; hairLength?: HairLength }[];
}[] = [
  {
    id: 'matrimonio',
    label: 'Matrimonio',
    summary: 'novia, mamá, damas y novio',
    venueType: 'event_center',
    readyBy: '16:00',
    people: [
      { label: 'Novia', services: ['makeup_bridal', 'hair_bridal', 'nails_gel'], hairLength: 'long' },
      { label: 'Madre de la novia', services: ['makeup_social', 'hair_styling'] },
      { label: 'Dama de honor', services: ['makeup_social', 'hair_styling'], hairLength: 'long' },
      { label: 'Dama de honor', services: ['makeup_social', 'hair_styling'] },
      { label: 'Novio', services: ['barber'], hairLength: 'short' },
    ],
  },
  {
    id: 'civil',
    label: 'Matrimonio civil',
    summary: 'novia y una acompañante',
    venueType: 'home',
    readyBy: '11:00',
    people: [
      { label: 'Novia', services: ['makeup_bridal', 'hair_styling'] },
      { label: 'Invitada', services: ['makeup_social'] },
    ],
  },
  {
    id: 'graduacion',
    label: 'Graduación',
    summary: 'maquillaje y peinado',
    venueType: 'home',
    readyBy: '19:00',
    people: [{ label: 'Festejada', services: ['makeup_social', 'hair_styling'], hairLength: 'long' }],
  },
  {
    id: 'fotos',
    label: 'Sesión de fotos',
    summary: 'maquillaje para cámara',
    venueType: 'office',
    readyBy: '10:00',
    people: [
      { label: 'Modelo', services: ['makeup_social', 'hair_blowout'] },
      { label: 'Modelo', services: ['makeup_men'], hairLength: 'short' },
    ],
  },
  {
    id: 'despedida',
    label: 'Despedida de soltera',
    summary: 'spa y uñas para la festejada y sus amigas',
    venueType: 'home',
    readyBy: '18:00',
    people: [
      { label: 'Festejada', services: ['spa_party', 'nails_manicure'] },
      { label: 'Invitada', services: ['spa_party'] },
      { label: 'Invitada', services: ['spa_party'] },
      { label: 'Invitada', services: ['massage_relax'] },
    ],
  },
  {
    id: 'novio',
    label: 'Novio y padrinos',
    summary: 'corte y barba antes de la ceremonia',
    venueType: 'hotel',
    readyBy: '15:00',
    people: [
      { label: 'Novio', services: ['barber_groom'], hairLength: 'short' },
      { label: 'Padrino', services: ['barber'], hairLength: 'short' },
      { label: 'Padrino', services: ['barber_beard'], hairLength: 'short' },
    ],
  },
  {
    id: 'hotel',
    label: 'Fiesta en hotel',
    summary: 'tres amigas antes de salir',
    venueType: 'hotel',
    readyBy: '20:30',
    people: [
      { label: 'Invitada', services: ['makeup_social', 'hair_blowout'] },
      { label: 'Invitada', services: ['makeup_social', 'hair_blowout'] },
      { label: 'Invitada', services: ['makeup_social', 'nails_manicure'] },
    ],
  },
];
