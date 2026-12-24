import { SERVICE_CATEGORIES, type ServiceCategoryId } from '../domain/catalog';
import type { Pro } from '../domain/types';

/** Foto de muestra por grupo de servicio, para tarjetas de categoría. */
export const GROUP_PHOTO: Record<string, string> = {
  Maquillaje: '/muestras/novia-maquillaje.jpg',
  Peluquería: '/muestras/ondas.jpg',
  Barbería: '/muestras/barberia.jpg',
  Uñas: '/muestras/unas-francesa.jpg',
  'Cejas y pestañas': '/muestras/editorial.jpg',
  'Masajes y spa': '/muestras/masaje.jpg',
};

/** La mejor foto aprobada de la profesional para un servicio; si no, la de su grupo. */
export function photoFor(pro: Pro, category?: ServiceCategoryId): string {
  const approved = pro.portfolio.filter((f) => f.approved);
  const svc = category && pro.services.find((s) => s.category === category);
  const cover = svc && svc.details?.photoIds?.map((id) => approved.find((f) => f.id === id)).find(Boolean);
  if (cover) return cover.src;
  const exact = category && approved.find((f) => f.category === category);
  if (exact) return exact.src;
  const group = category && SERVICE_CATEGORIES.find((c) => c.id === category)?.group;
  const sameGroup = group && approved.find((f) => SERVICE_CATEGORIES.find((c) => c.id === f.category)?.group === group);
  if (sameGroup) return sameGroup.src;
  if (group) return GROUP_PHOTO[group]!;
  return approved[0]?.src ?? GROUP_PHOTO.Maquillaje!;
}
