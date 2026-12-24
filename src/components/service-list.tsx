'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Plus } from 'lucide-react';
import { photoFor } from '@/lib/data/photos';
import { CATEGORY_GROUPS, SERVICE_CATEGORIES, type ServiceCategoryId } from '@/lib/domain/catalog';
import { clp, splitTotal } from '@/lib/domain/pricing';
import { detailsOf, publishMissing } from '@/lib/domain/service';
import type { Pro } from '@/lib/domain/types';
import { useStore } from '@/lib/store';
import { ServiceEditor } from './service-editor';
import { Badge, Box, Empty, LinkButton, Photo } from './ui';

const editHref = (c: ServiceCategoryId) => `/panel?s=servicios&editar=${c}`;

export function Services({ pro }: { pro: Pro }) {
  const { state } = useStore();
  const editing = useSearchParams().get('editar');
  const category = SERVICE_CATEGORIES.find((c) => c.id === editing)?.id;
  if (category) return <ServiceEditor key={`${pro.id}-${category}`} pro={pro} category={category} />;
  const free = SERVICE_CATEGORIES.filter((c) => !pro.services.some((s) => s.category === c.id));
  return (
    <div className="space-y-4">
      <Box>
        <h2 className="mb-1 text-xl font-semibold">Mis servicios</h2>
        <p className="mb-2 text-sm text-ink-soft">Cada servicio publicado aparece en la búsqueda. "Recibes" ya descuenta IVA y tu comisión de {pro.commissionRate}%.</p>
        {pro.services.length === 0 ? (
          <Empty title="Todavía no armas ningún servicio">Elige uno abajo: parte con un paso a paso sugerido para tu rubro.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {pro.services.map((s) => {
              const missing = state.serviceDetails && !s.published ? publishMissing(s) : [];
              const extras = detailsOf(s).extras.length;
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="w-16 shrink-0"><Photo src={photoFor(pro, s.category)} alt="" ratio="1 / 1" label={false} className="rounded" /></div>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-semibold">{s.name} <Badge tone={s.published ? 'ok' : 'neutral'}>{s.published ? 'Publicado' : 'Pausado'}</Badge></p>
                    <p className="text-sm text-ink-soft">{s.minutes} min{extras > 0 && `, ${extras} ${extras === 1 ? 'adicional' : 'adicionales'}`}</p>
                    {missing.length > 0 && <p className="text-sm text-warn">Para publicar falta: {missing.join(', ')}</p>}
                  </div>
                  <p className="text-right text-sm">
                    <span className="block text-lg">{clp(s.pricePerPersonClp)}</span>
                    <span className="text-ink-soft">recibes {clp(splitTotal(s.pricePerPersonClp, pro.commissionRate).proPayoutClp)}</span>
                  </p>
                  <LinkButton href={editHref(s.category)} variant="outline">Editar</LinkButton>
                </li>
              );
            })}
          </ul>
        )}
      </Box>
      {free.length > 0 && (
        <Box>
          <h2 className="mb-1 text-lg font-semibold">Armar un servicio nuevo</h2>
          <p className="mb-3 text-sm text-ink-soft">Cada rubro trae sus propias preguntas: tipos de piel, de pelo o de uñas, productos y cuidados.</p>
          <div className="space-y-3">
            {CATEGORY_GROUPS.filter((g) => free.some((c) => c.group === g)).map((g) => (
              <div key={g}>
                <h3 className="mb-1.5 text-sm font-semibold">{g}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {free.filter((c) => c.group === g).map((c) => (
                    <Link key={c.id} href={editHref(c.id)} className="chip !min-h-11"><Plus aria-hidden="true" className="h-4 w-4" /> {c.label}</Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Box>
      )}
    </div>
  );
}
