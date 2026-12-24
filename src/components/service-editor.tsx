'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUp, Plus, Trash2 } from 'lucide-react';
import { HAIR_CATEGORIES, HAIR_LENGTHS, SPACE_NEEDS, categoryLabel, type HairLength, type ServiceCategoryId } from '@/lib/domain/catalog';
import { clp, splitTotal } from '@/lib/domain/pricing';
import {
  editable, GROUP_OPTIONS, groupOf, hairPriceFactor, LIMITS, newService, OCCASIONS, PRODUCT_TAGS, publishMissing, serviceErrors, stepMinutes, unitPrice,
} from '@/lib/domain/service';
import type { Pro, ProService, ServiceDetails } from '@/lib/domain/types';
import { useStore } from '@/lib/store';
import { Badge, Box, Button, Field, Photo } from './ui';

const digits = (v: string, max = 7) => Number(v.replace(/\D/g, '').slice(0, max)) || 0;
const toggle = <T,>(xs: readonly T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

function Num({ id, label, value, onChange, max, className = '', hideLabel = false }: { id: string; label: string; value: number; onChange: (n: number) => void; max?: number; className?: string; hideLabel?: boolean }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1 block text-xs text-ink-soft'}>{label}</label>
      <input id={id} className="field" inputMode="numeric" value={value || ''} placeholder="0" onChange={(e) => onChange(digits(e.target.value, max))} />
    </div>
  );
}

function Chips<T extends string>({ label, hint, options, value, onChange, max }: { label: string; hint?: string; options: readonly { id: T; label: string }[]; value: readonly T[]; onChange: (v: T[]) => void; max?: number }) {
  const full = max !== undefined && value.length >= max;
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}{max !== undefined && <span className="font-normal text-ink-soft"> ({value.length} de {max})</span>}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button type="button" key={o.id} className="chip !min-h-11 disabled:opacity-45" aria-pressed={value.includes(o.id)} disabled={full && !value.includes(o.id)} onClick={() => onChange(toggle(value, o.id))}>
            {o.label}
          </button>
        ))}
      </div>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </fieldset>
  );
}
const asOptions = (xs: readonly string[]) => xs.map((x) => ({ id: x, label: x }));

function Section({ title, intro, children, error }: { title: string; intro?: string; children: ReactNode; error?: string }) {
  return (
    <Box as="section" className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        {intro && <p className="text-sm text-ink-soft">{intro}</p>}
      </div>
      {children}
      {error && <p role="alert" className="rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">{error}</p>}
    </Box>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} className="flex h-11 w-11 shrink-0 items-center justify-center rounded text-ink-soft hover:bg-bad-soft hover:text-bad" onClick={onClick}>
      <Trash2 aria-hidden="true" className="h-4 w-4" />
    </button>
  );
}

/** La barra del servicio: la misma idea de la barra del día, para una sola persona. */
export function StepBar({ steps }: { steps: ServiceDetails['steps'] }) {
  const total = Math.max(1, stepMinutes(steps));
  const shades = ['#b3245f', '#8e1a4a'];
  return (
    <div aria-hidden="true" className="flex h-7 gap-0.5 overflow-hidden rounded bg-brand-soft">
      {steps.map((s, i) => (
        <div key={i} className="flex min-w-0 items-center justify-center px-1 text-[11px] font-semibold text-white" style={{ width: `${(s.minutes / total) * 100}%`, background: shades[i % 2] }}>
          <span className="truncate">{s.minutes}</span>
        </div>
      ))}
    </div>
  );
}

/** Cuánto paga la clienta y cuánto recibe la profesional, con lo que hay escrito ahora. */
function Earnings({ s, rate }: { s: ProService; rate: number }) {
  const id = useId();
  const [people, setPeople] = useState(1);
  const [hair, setHair] = useState<HairLength>('short');
  const total = Math.round(unitPrice(s, people) * hairPriceFactor(hair, s.category, s)) * people;
  const split = splitTotal(total, rate);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Field label="Personas" htmlFor={`${id}-n`}>
          <select id={`${id}-n`} className="field" value={people} onChange={(e) => setPeople(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => <option key={n}>{n}</option>)}
          </select>
        </Field>
        {HAIR_CATEGORIES.includes(s.category) && (
          <Field label="Largo del pelo" htmlFor={`${id}-h`}>
            <select id={`${id}-h`} className="field" value={hair} onChange={(e) => setHair(e.target.value as HairLength)}>
              {HAIR_LENGTHS.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
            </select>
          </Field>
        )}
      </div>
      <dl className="space-y-1 text-sm">
        <div className="flex justify-between"><dt>La clienta paga</dt><dd>{clp(total)}</dd></div>
        <div className="flex justify-between text-ink-soft"><dt>IVA incluido</dt><dd>-{clp(total - split.netClp)}</dd></div>
        <div className="flex justify-between text-ink-soft"><dt>Comisión {rate}%</dt><dd>-{clp(split.commissionClp)}</dd></div>
        <div className="flex items-baseline justify-between border-t border-line pt-2"><dt className="font-semibold">Recibes</dt><dd className="price text-3xl">{clp(split.proPayoutClp)}</dd></div>
      </dl>
    </div>
  );
}

function Photos({ pro, category, value, onChange }: { pro: Pro; category: ServiceCategoryId; value: string[]; onChange: (fn: (ids: string[]) => string[]) => void }) {
  const { uploadPhoto } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const chosen = value.filter((id) => pro.portfolio.some((f) => f.id === id));
  const full = chosen.length >= LIMITS.photos;
  return (
    <>
      {pro.portfolio.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {pro.portfolio.map((f) => {
            const at = chosen.indexOf(f.id);
            return (
              <li key={f.id}>
                <button type="button" aria-pressed={at >= 0} aria-label={`${f.caption}${at === 0 ? ', portada' : ''}`} disabled={full && at < 0} onClick={() => onChange((ids) => toggle(ids.filter((id) => pro.portfolio.some((x) => x.id === id)), f.id))} className={`relative block w-full overflow-hidden rounded-[var(--radius-box)] border-2 disabled:opacity-45 ${at >= 0 ? 'border-brand' : 'border-transparent hover:border-line'}`}>
                  <Photo src={f.src} alt="" ratio="1 / 1" label={false} />
                  {at >= 0 && <span className="absolute left-1 top-1 rounded bg-brand px-1.5 py-0.5 text-xs font-semibold text-white">{at === 0 ? 'Portada' : at + 1}</span>}
                  {!f.approved && <span className="absolute inset-x-1 bottom-1"><Badge tone="warn">En revisión</Badge></span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div>
        <label htmlFor="svc-photo" className="mb-1 block text-sm font-medium">Subir una foto de este servicio</label>
        <input
          id="svc-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy || full}
          className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded file:border-0 file:bg-brand-soft file:px-4 file:font-semibold file:text-brand-dark"
          onChange={async (e) => {
            const input = e.currentTarget;
            const f = input.files?.[0];
            if (!f) return;
            if (f.size > 10 * 1024 * 1024) return setError('La foto pesa más de 10 MB. Elige una más liviana.');
            setError('');
            setBusy(true);
            const id = await uploadPhoto(pro.id, f, categoryLabel(category), category);
            setBusy(false);
            input.value = '';
            if (id) onChange((ids) => [...ids, id]);
            else setError('No pudimos subir la foto. Intenta de nuevo.');
          }}
        />
        <p className="mt-1 text-xs text-ink-soft">{busy ? 'Subiendo…' : 'Hasta 10 MB. Va a tu portafolio y el equipo la revisa antes de mostrarla.'}</p>
      </div>
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
    </>
  );
}

export function ServiceEditor({ pro, category }: { pro: Pro; category: ServiceCategoryId }) {
  const { state, saveService, removeService } = useStore();
  const router = useRouter();
  const existing = pro.services.find((s) => s.category === category);
  const [s, setS] = useState(() => editable(existing ?? newService(category)));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(!existing);
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const d = s.details;
  const group = groupOf(category);
  const opts = GROUP_OPTIONS[group];
  const errors = serviceErrors(s);
  const missing = publishMissing(s);
  const hasErrors = Object.keys(errors).length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const edit = (fn: (x: typeof s) => typeof s) => {
    setS(fn);
    setDirty(true);
    setSaved(false);
  };
  const up = (patch: Partial<Omit<ProService, 'details'>>) => edit((x) => ({ ...x, ...patch }));
  const det = (patch: Partial<ServiceDetails>) => edit((x) => ({ ...x, details: { ...x.details, ...patch } }));
  /** La duración es la suma de los pasos: así nunca se contradicen. */
  const setSteps = (steps: ServiceDetails['steps']) => edit((x) => ({ ...x, minutes: stepMinutes(steps), details: { ...x.details, steps } }));
  const setStep = (i: number, patch: Partial<ServiceDetails['steps'][number]>) => setSteps(d.steps.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const setExtra = (i: number, patch: Partial<ServiceDetails['extras'][number]>) => det({ extras: d.extras.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
  const setTier = (i: number, patch: Partial<ServiceDetails['tiers'][number]>) => det({ tiers: d.tiers.map((x, k) => (k === i ? { ...x, ...patch } : x)) });

  const save = async (published: boolean) => {
    setTried(true);
    if (hasErrors) return top.current?.scrollIntoView({ block: 'start' });
    setSaving(true);
    const ok = await saveService(pro.id, { ...s, name: s.name.trim(), includes: s.includes.trim(), published });
    setSaving(false);
    if (!ok) return;
    setS((x) => ({ ...x, published }));
    setDirty(false);
    setSaved(true);
  };
  const back = () => {
    if (!dirty || window.confirm('Tienes cambios sin guardar. ¿Salir igual?')) router.push('/panel?s=servicios');
  };
  const show = (k: keyof typeof errors) => (tried || k === 'steps' || k === 'minutes' ? errors[k] : undefined);

  return (
    <div ref={top}>
      <button type="button" className="link mb-2 min-h-11 text-sm" onClick={back}>Volver a mis servicios</button>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="text-2xl font-semibold">{existing ? s.name || categoryLabel(category) : `Armar servicio: ${categoryLabel(category).toLowerCase()}`}</h2>
        <Badge tone={s.published ? 'ok' : 'neutral'}>{s.published ? 'Publicado' : existing ? 'Pausado' : 'Sin guardar'}</Badge>
      </div>
      {!state.serviceDetails && (
        <p role="status" className="mb-4 rounded-[var(--radius-box)] bg-warn-soft p-3 text-sm text-warn">A la base de datos le falta la migración 0006. Por ahora solo se guardan nombre, precio, duración y qué incluye.</p>
      )}
      {tried && hasErrors && <p role="alert" className="mb-4 rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">No guardamos todavía: {Object.values(errors).join(' ')}</p>}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <Section title="Fotos" intro={`Elige hasta ${LIMITS.photos} trabajos de tu portafolio. La primera es la portada.`}>
            <Photos pro={pro} category={category} value={d.photoIds} onChange={(fn) => edit((x) => ({ ...x, details: { ...x.details, photoIds: fn(x.details.photoIds) } }))} />
          </Section>

          <Section title="Qué ofreces" error={show('name')}>
            <Field label="Nombre" htmlFor="svc-name" hint={`${s.name.length} de ${LIMITS.name} letras`}>
              <input id="svc-name" className="field" maxLength={LIMITS.name} value={s.name} onChange={(e) => up({ name: e.target.value })} />
            </Field>
            <Field label="Qué incluye" htmlFor="svc-inc" hint={`${s.includes.length} de ${LIMITS.includes} letras`}>
              <textarea id="svc-inc" className="field" rows={2} maxLength={LIMITS.includes} value={s.includes} onChange={(e) => up({ includes: e.target.value })} />
            </Field>
            <Chips label="Para qué ocasiones" options={asOptions(OCCASIONS)} value={d.occasions} onChange={(occasions) => det({ occasions })} />
            <Chips label="Técnicas y acabados" options={asOptions(opts.styles)} value={d.styles} max={LIMITS.styles} onChange={(styles) => det({ styles })} />
            <Chips label={opts.suitedLabel} options={asOptions(opts.suitedFor)} value={d.suitedFor} onChange={(suitedFor) => det({ suitedFor })} />
          </Section>

          <Section title={`Paso a paso: ${s.minutes} minutos`} intro="La clienta ve qué harás y en cuánto rato. La suma es la duración con que calculamos tu hora de llegada." error={show('steps') ?? show('minutes')}>
            <StepBar steps={d.steps} />
            <ol className="space-y-2">
              {d.steps.map((x, i) => (
                <li key={i} className="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
                  <label htmlFor={`st-${i}`} className="sr-only">Paso {i + 1}</label>
                  <input id={`st-${i}`} className="field min-w-0 flex-1 basis-full sm:basis-0" maxLength={40} value={x.name} onChange={(e) => setStep(i, { name: e.target.value })} />
                  <Num id={`sm-${i}`} label={`Minutos del paso ${i + 1}`} hideLabel className="w-16 shrink-0" max={3} value={x.minutes} onChange={(minutes) => setStep(i, { minutes })} />
                  <span aria-hidden="true" className="mr-auto text-sm text-ink-soft sm:mr-0">min</span>
                  <button type="button" aria-label={`Subir el paso ${i + 1}`} disabled={i === 0} className="flex h-11 w-9 shrink-0 items-center justify-center rounded text-ink-soft hover:bg-page disabled:opacity-30" onClick={() => setSteps(d.steps.map((y, k) => (k === i - 1 ? d.steps[i]! : k === i ? d.steps[i - 1]! : y)))}>
                    <ArrowUp aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <RemoveButton label={`Quitar el paso ${i + 1}`} onClick={() => setSteps(d.steps.filter((_, k) => k !== i))} />
                </li>
              ))}
            </ol>
            {d.steps.length < LIMITS.steps && (
              <button type="button" className="link inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold" onClick={() => setSteps([...d.steps, { name: '', minutes: 10 }])}>
                <Plus aria-hidden="true" className="h-4 w-4" /> Agregar paso
              </button>
            )}
          </Section>

          <Section title="Precio" error={show('price') ?? show('tiers') ?? show('hair')}>
            <div className="grid grid-cols-2 gap-3">
              <Num id="svc-price" label="Precio por persona" value={s.pricePerPersonClp} onChange={(pricePerPersonClp) => up({ pricePerPersonClp })} />
              <Num id="svc-min" label="Mínimo de personas para ir" max={2} value={d.minPeople} onChange={(n) => det({ minPeople: Math.min(40, Math.max(1, n)) })} />
            </div>
            <div>
              <p className="text-sm font-medium">Precio por grupo</p>
              <p className="mb-2 text-xs text-ink-soft">Cuando varias personas del mismo evento piden este servicio, cada una paga el precio del tramo.</p>
              <ul className="space-y-2">
                {d.tiers.map((t, i) => (
                  <li key={i} className="flex items-end gap-2">
                    <Num id={`tf-${i}`} label="Desde (personas)" className="w-32" max={2} value={t.from} onChange={(from) => setTier(i, { from })} />
                    <Num id={`tp-${i}`} label="Precio por persona" className="min-w-0 flex-1" value={t.priceClp} onChange={(priceClp) => setTier(i, { priceClp })} />
                    <RemoveButton label={`Quitar el tramo ${i + 1}`} onClick={() => det({ tiers: d.tiers.filter((_, k) => k !== i) })} />
                  </li>
                ))}
              </ul>
              {d.tiers.length < LIMITS.tiers && (
                <button type="button" className="link inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold" onClick={() => det({ tiers: [...d.tiers, { from: Math.max(1, ...d.tiers.map((t) => t.from)) + 3, priceClp: Math.round((s.pricePerPersonClp * 0.9) / 500) * 500 }] })}>
                  <Plus aria-hidden="true" className="h-4 w-4" /> Agregar tramo
                </button>
              )}
            </div>
            {HAIR_CATEGORIES.includes(category) && (
              <fieldset>
                <legend className="text-sm font-medium">Recargo por largo del pelo (%)</legend>
                <p className="mb-2 text-xs text-ink-soft">Sube el precio y el tiempo en el mismo porcentaje. El pelo corto paga el precio base.</p>
                <div className="grid grid-cols-3 items-end gap-2">
                  {(['medium', 'long', 'extra_long'] as const).map((h) => (
                    <Num key={h} id={`hp-${h}`} label={HAIR_LENGTHS.find((x) => x.id === h)!.label} max={3} value={d.hairPct[h]} onChange={(n) => det({ hairPct: { ...d.hairPct, [h]: n } })} />
                  ))}
                </div>
              </fieldset>
            )}
          </Section>

          <Section title="Adicionales" intro="Lo que cada persona puede sumar al reservar. Se cobra aparte y alarga el servicio." error={show('extras')}>
            <ul className="space-y-3">
              {d.extras.map((x, i) => (
                <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_72px_44px] items-end gap-2 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_80px_44px]">
                  <div className="col-span-3 sm:col-span-1">
                    <label htmlFor={`en-${i}`} className="mb-1 block text-xs text-ink-soft">Nombre</label>
                    <input id={`en-${i}`} className="field" maxLength={40} value={x.name} onChange={(e) => setExtra(i, { name: e.target.value })} />
                  </div>
                  <Num id={`ep-${i}`} label="Precio" value={x.priceClp} onChange={(priceClp) => setExtra(i, { priceClp })} />
                  <Num id={`em-${i}`} label="Minutos" max={3} value={x.minutes} onChange={(minutes) => setExtra(i, { minutes })} />
                  <RemoveButton label={`Quitar el adicional ${i + 1}`} onClick={() => det({ extras: d.extras.filter((_, k) => k !== i) })} />
                </li>
              ))}
            </ul>
            {d.extras.length < LIMITS.extras && (
              <button type="button" className="link inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold" onClick={() => det({ extras: [...d.extras, { id: crypto.randomUUID(), name: '', priceClp: 5000, minutes: 10 }] })}>
                <Plus aria-hidden="true" className="h-4 w-4" /> Agregar adicional
              </button>
            )}
          </Section>

          <Section title="Productos y alergias" intro="Se muestra antes de reservar, para que nadie se lleve una sorpresa en la piel.">
            <Chips label="Contiene" hint="Marca todo lo que uses, aunque sea en un solo paso." options={asOptions(opts.contains)} value={d.contains} onChange={(contains) => det({ contains })} />
            <Chips label="Tus productos son" options={asOptions(PRODUCT_TAGS)} value={d.productTags} onChange={(productTags) => det({ productTags })} />
          </Section>

          <Section title="Lugar y cuidados">
            <Chips label="Qué necesitas del lugar" hint="Si falta y lo traes en tu kit, se cobra lo que definiste en Comunas y kit." options={SPACE_NEEDS.map((n) => ({ id: n.id, label: n.label }))} value={d.needs ?? []} onChange={(needs) => det({ needs })} />
            <Field label="Cómo debe prepararse la persona" htmlFor="svc-prep">
              <textarea id="svc-prep" className="field" rows={2} maxLength={200} value={d.prep} onChange={(e) => det({ prep: e.target.value })} />
            </Field>
            <Field label="Cuidados después" htmlFor="svc-after">
              <textarea id="svc-after" className="field" rows={2} maxLength={200} value={d.aftercare} onChange={(e) => det({ aftercare: e.target.value })} />
            </Field>
          </Section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <Box className="space-y-4 border border-line">
            <h3 className="text-lg font-semibold">Lo que ganas</h3>
            <Earnings s={s} rate={pro.commissionRate} />
          </Box>
          <Box className="space-y-3 border border-line">
            {!s.published && state.serviceDetails && missing.length > 0 && <p className="text-sm">Para publicar falta: <strong>{missing.join(', ')}</strong>.</p>}
            {s.published ? (
              <>
                <Button type="button" className="w-full" disabled={saving || !dirty} onClick={() => void save(true)}>{saving ? 'Guardando…' : 'Guardar cambios'}</Button>
                <Button type="button" variant="outline" className="w-full" disabled={saving} onClick={() => void save(false)}>Pausar</Button>
              </>
            ) : (
              <>
                <Button type="button" className="w-full" disabled={saving || (state.serviceDetails && missing.length > 0)} onClick={() => void save(true)}>{saving ? 'Guardando…' : 'Guardar y publicar'}</Button>
                <Button type="button" variant="outline" className="w-full" disabled={saving || !dirty} onClick={() => void save(false)}>Guardar en pausa</Button>
              </>
            )}
            <p role="status" className={`text-sm ${saved ? 'text-ok' : 'text-ink-soft'}`}>{saved ? 'Guardado.' : dirty ? 'Tienes cambios sin guardar.' : ''}</p>
            {existing && (
              <button
                type="button"
                disabled={saving}
                className="min-h-11 text-sm text-bad hover:underline"
                onClick={async () => {
                  if (!window.confirm(`¿Eliminar "${existing.name}"? Las reservas ya hechas se mantienen.`)) return;
                  if (await removeService(pro.id, category)) router.push('/panel?s=servicios');
                }}
              >
                Eliminar servicio
              </button>
            )}
          </Box>
        </aside>
      </div>
    </div>
  );
}
