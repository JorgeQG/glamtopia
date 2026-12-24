'use client';

import { HAIR_CATEGORIES } from '@/lib/domain/catalog';
import { clp } from '@/lib/domain/pricing';
import { detailsOf, GROUP_OPTIONS, groupOf } from '@/lib/domain/service';
import type { Pro, ProService } from '@/lib/domain/types';
import { StepBar } from './service-editor';
import { Badge, Photo } from './ui';

/** Un servicio en la ficha pública: lo esencial a la vista y el resto al abrirlo. */
export function ServiceCard({ pro, service: s, open }: { pro: Pro; service: ProService; open: boolean }) {
  const d = detailsOf(s);
  const photos = d.photoIds.flatMap((id) => pro.portfolio.find((f) => f.id === id && f.approved) ?? []);
  const rows: [string, string][] = [
    ['Ideal para', d.occasions.join(', ')],
    ['Técnicas', d.styles.join(', ')],
    [GROUP_OPTIONS[groupOf(s.category)].suitedLabel, d.suitedFor.join(', ')],
    ['Productos', d.productTags.join(', ')],
    ['Antes', d.prep],
    ['Después', d.aftercare],
  ];
  const full = d.steps.length > 0 || rows.some(([, v]) => v);
  const head = (
    <span className="flex w-full items-start justify-between gap-3">
      <span className="min-w-0">
        <span className="block font-semibold">{s.name}</span>
        <span className="block text-sm text-ink-soft">
          {s.includes}{s.includes && ' · '}{s.minutes} min{HAIR_CATEGORIES.includes(s.category) && ', más con pelo largo'}
        </span>
        {d.minPeople > 1 && <Badge>Mínimo {d.minPeople} personas</Badge>}
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-lg">{clp(s.pricePerPersonClp)}</span>
        {full && <span className="link text-sm font-semibold group-open:hidden">Ver detalle</span>}
        {full && <span className="link hidden text-sm font-semibold group-open:inline">Cerrar</span>}
      </span>
    </span>
  );
  if (!full) return <div className="py-3">{head}</div>;
  return (
    <details open={open} className="group py-3">
      <summary className="list-none rounded [&::-webkit-details-marker]:hidden">{head}</summary>
      <div className="mt-3 space-y-4">
        {photos.length > 0 && (
          <ul className="flex gap-2 overflow-x-auto">
            {photos.map((f) => <li key={f.id} className="w-24 shrink-0"><Photo src={f.src} alt={f.caption} ratio="1 / 1" label={false} className="rounded" /></li>)}
          </ul>
        )}
        {d.steps.length > 0 && (
          <div>
            <h4 className="mb-1.5 text-sm font-semibold">Paso a paso</h4>
            <StepBar steps={d.steps} />
            <ol className="mt-2 grid gap-x-6 text-sm sm:grid-cols-2">
              {d.steps.map((x, i) => <li key={i} className="flex justify-between gap-2 py-0.5"><span>{x.name}</span><span className="text-ink-soft">{x.minutes} min</span></li>)}
            </ol>
          </div>
        )}
        {(d.tiers.length > 0 || d.extras.length > 0) && (
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            {d.extras.length > 0 && (
              <div>
                <h4 className="font-semibold">Adicionales</h4>
                <ul>{d.extras.map((x) => <li key={x.id} className="flex justify-between gap-2 py-0.5"><span>{x.name}{x.minutes > 0 && <span className="text-ink-soft"> ({x.minutes} min)</span>}</span><span>{clp(x.priceClp)}</span></li>)}</ul>
              </div>
            )}
            {d.tiers.length > 0 && (
              <div>
                <h4 className="font-semibold">Precio por grupo</h4>
                <ul>{[...d.tiers].sort((a, b) => a.from - b.from).map((t) => <li key={t.from} className="flex justify-between gap-2 py-0.5"><span>Desde {t.from} personas</span><span>{clp(t.priceClp)} c/u</span></li>)}</ul>
              </div>
            )}
          </div>
        )}
        {d.contains.length > 0 && <p className="rounded-[var(--radius-box)] bg-warn-soft p-3 text-sm"><strong>Contiene:</strong> {d.contains.join(', ')}. Si tienes alergias, cuéntalo al reservar.</p>}
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
          {rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-soft">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
    </details>
  );
}
