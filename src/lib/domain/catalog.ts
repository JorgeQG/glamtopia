/**
 * Listas cerradas del dominio. En Eatopía el equivalente son las 17
 * categorías de menú, los cuatro tipos de tiempo y el equipamiento de
 * cocina. Aquí la unidad que se contrata es el *servicio por persona*.
 *
 * Cuando exista la base de datos, cada lista se replica como CHECK en SQL y
 * se compara en una prueba de paridad, igual que `sql-parity.test.ts`.
 */

export const SERVICE_CATEGORIES = [
  { id: 'makeup_social', label: 'Maquillaje social', group: 'Maquillaje', baseMinutes: 50 },
  { id: 'makeup_bridal', label: 'Maquillaje de novia', group: 'Maquillaje', baseMinutes: 80 },
  { id: 'makeup_men', label: 'Maquillaje / grooming masculino', group: 'Maquillaje', baseMinutes: 25 },
  { id: 'makeup_fx', label: 'Maquillaje artístico / FX', group: 'Maquillaje', baseMinutes: 90 },
  { id: 'hair_styling', label: 'Peinado', group: 'Peluquería', baseMinutes: 45 },
  { id: 'hair_bridal', label: 'Peinado de novia', group: 'Peluquería', baseMinutes: 75 },
  { id: 'hair_blowout', label: 'Brushing / ondas', group: 'Peluquería', baseMinutes: 40 },
  { id: 'hair_cut', label: 'Corte', group: 'Peluquería', baseMinutes: 40 },
  { id: 'hair_kids', label: 'Peinado infantil', group: 'Peluquería', baseMinutes: 25 },
  { id: 'barber', label: 'Barbería (corte y barba)', group: 'Barbería', baseMinutes: 40 },
  { id: 'barber_beard', label: 'Barba con toalla caliente', group: 'Barbería', baseMinutes: 30 },
  { id: 'barber_groom', label: 'Novio: corte, barba y grooming', group: 'Barbería', baseMinutes: 70 },
  { id: 'nails_manicure', label: 'Manicure', group: 'Uñas', baseMinutes: 40 },
  { id: 'nails_gel', label: 'Uñas gel / esmaltado permanente', group: 'Uñas', baseMinutes: 60 },
  { id: 'nails_pedicure', label: 'Pedicure', group: 'Uñas', baseMinutes: 50 },
  { id: 'brows', label: 'Perfilado de cejas', group: 'Cejas y pestañas', baseMinutes: 20 },
  { id: 'lashes', label: 'Pestañas postizas / lifting', group: 'Cejas y pestañas', baseMinutes: 35 },
  { id: 'massage_relax', label: 'Masaje de relajación', group: 'Masajes y spa', baseMinutes: 60 },
  { id: 'massage_deep', label: 'Masaje descontracturante', group: 'Masajes y spa', baseMinutes: 60 },
  { id: 'spa_party', label: 'Spa para despedidas', group: 'Masajes y spa', baseMinutes: 75 },
] as const;

export type ServiceCategoryId = (typeof SERVICE_CATEGORIES)[number]['id'];

export const CATEGORY_GROUPS = ['Maquillaje', 'Peluquería', 'Barbería', 'Uñas', 'Cejas y pestañas', 'Masajes y spa'] as const;

export function categoryLabel(id: ServiceCategoryId): string {
  return SERVICE_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

/** El largo del pelo cambia precio y duración de peluquería; el recargo lo fija cada servicio (service.ts). */
export const HAIR_LENGTHS = [
  { id: 'short', label: 'Corto' },
  { id: 'medium', label: 'Medio' },
  { id: 'long', label: 'Largo' },
  { id: 'extra_long', label: 'Muy largo / extensiones' },
] as const;
export type HairLength = (typeof HAIR_LENGTHS)[number]['id'];

export const HAIR_CATEGORIES: readonly ServiceCategoryId[] = [
  'hair_styling',
  'hair_bridal',
  'hair_blowout',
  'hair_cut',
];

/**
 * Dónde ocurre el servicio. Reemplaza "a domicilio · corporativo" de Eatopía:
 * el lugar cambia el acceso (horario de ingreso, permiso del recinto,
 * estacionamiento) y si se pide facturación.
 */
export const VENUE_TYPES = [
  { id: 'home', label: 'Domicilio', hint: 'Casa o departamento' },
  { id: 'hotel', label: 'Hotel', hint: 'Habitación o suite' },
  { id: 'event_center', label: 'Centro de eventos', hint: 'Camarín o sala de novias' },
  { id: 'office', label: 'Empresa / set', hint: 'Oficina, set de foto o TV (con factura)' },
] as const;
export type VenueType = (typeof VENUE_TYPES)[number]['id'];

export function venueLabel(id: VenueType): string {
  return VENUE_TYPES.find((v) => v.id === id)?.label ?? id;
}

/**
 * Condiciones del lugar. Es el "equipamiento de cocina" de Eatopía al revés:
 * la estilista trae casi todo, pero necesita espacio, luz y enchufes. Lo que
 * falta se resuelve con el kit que ella trae (aro de luz, silla plegable),
 * que puede tener costo, igual que el arriendo de equipo del chef.
 */
export const SPACE_NEEDS = [
  { id: 'outlets', label: 'Enchufes cerca', kitItem: 'Alargador y zapatilla' },
  { id: 'natural_light', label: 'Buena luz', kitItem: 'Aro de luz LED' },
  { id: 'chair', label: 'Silla alta o de comedor', kitItem: 'Silla de maquillaje plegable' },
  { id: 'table', label: 'Mesa o tocador', kitItem: 'Mesa plegable' },
  { id: 'sink', label: 'Lavamanos cerca', kitItem: 'Lavacabezas portátil' },
] as const;
export type SpaceNeed = (typeof SPACE_NEEDS)[number]['id'];

export function spaceNeedLabel(id: SpaceNeed): string {
  return SPACE_NEEDS.find((s) => s.id === id)?.label ?? id;
}

export const PARTICIPANT_ROLES = ['Novia', 'Novio', 'Madre de la novia', 'Dama de honor', 'Padrino', 'Invitada', 'Invitado', 'Niña', 'Festejada', 'Festejado', 'Modelo', 'Otra persona'] as const;

/** Comunas del mapa, por región (mismos nombres que `components/coverage-map/geo`; lo comprueba una prueba). */
export const COMMUNE_REGIONS = [
  { id: 'metropolitana', label: 'Región Metropolitana', communes: [
    'Alhué', 'Buin', 'Calera de Tango', 'Cerrillos', 'Cerro Navia', 'Colina', 'Conchalí', 'Curacaví', 'El Bosque',
    'El Monte', 'Estación Central', 'Huechuraba', 'Independencia', 'Isla de Maipo', 'La Cisterna', 'La Florida',
    'La Granja', 'La Pintana', 'La Reina', 'Lampa', 'Las Condes', 'Lo Barnechea', 'Lo Espejo', 'Lo Prado', 'Macul',
    'Maipú', 'María Pinto', 'Melipilla', 'Ñuñoa', 'Padre Hurtado', 'Paine', 'Pedro Aguirre Cerda', 'Peñaflor',
    'Peñalolén', 'Pirque', 'Providencia', 'Pudahuel', 'Puente Alto', 'Quilicura', 'Quinta Normal', 'Recoleta',
    'Renca', 'San Bernardo', 'San Joaquín', 'San José de Maipo', 'San Miguel', 'San Pedro', 'San Ramón', 'Santiago',
    'Talagante', 'Tiltil', 'Vitacura',
  ] },
  { id: 'valparaiso', label: 'Región de Valparaíso', communes: [
    'Algarrobo', 'Cabildo', 'Calera', 'Calle Larga', 'Cartagena', 'Casablanca', 'Catemu', 'Concón', 'El Quisco',
    'El Tabo', 'Hijuelas', 'La Cruz', 'La Ligua', 'Limache', 'Llaillay', 'Los Andes', 'Nogales', 'Olmué', 'Panquehue',
    'Papudo', 'Petorca', 'Puchuncaví', 'Putaendo', 'Quillota', 'Quilpué', 'Quintero', 'Rinconada', 'San Antonio',
    'San Esteban', 'San Felipe', 'Santa María', 'Santo Domingo', 'Valparaíso', 'Villa Alemana', 'Viña del Mar',
    'Zapallar',
  ] },
] as const;
export type RegionId = (typeof COMMUNE_REGIONS)[number]['id'];
export type Commune = (typeof COMMUNE_REGIONS)[number]['communes'][number];
export const COMMUNES: readonly Commune[] = COMMUNE_REGIONS.flatMap((r) => [...r.communes]);

export const SPECIALTY_BADGES = ['Novias', 'Pieles maduras', 'Piel sensible', 'Pelo afro y rizado', 'Editorial / moda', 'Eventos masivos', 'Bilingüe'] as const;
