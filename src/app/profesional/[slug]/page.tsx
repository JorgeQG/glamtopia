'use client';

import { Suspense, use, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FavoriteButton, shortName } from '@/components/cards';
import { Timeline } from '@/components/timeline';
import { Badge, Box, Button, Container, Crumbs, Empty, Field, LinkButton, Loading, Photo, Stars } from '@/components/ui';
import { SPACE_NEEDS, venueLabel, type ServiceCategoryId } from '@/lib/domain/catalog';
import { eventLines, linesFor, subQuery } from '@/lib/domain/event';
import { fromPrice } from '@/lib/domain/listings';
import { clp } from '@/lib/domain/pricing';
import { CoverageView } from '@/components/coverage-map/coverage';
import { ServiceCard } from '@/components/service-card';
import { detailsOf } from '@/lib/domain/service';
import { ReputationBar } from '@/components/reputation-bar';
import { fmtMinutes } from '@/lib/domain/schedule';
import { evaluate, REJECTION_LABEL } from '@/lib/domain/search';
import type { Pro } from '@/lib/domain/types';
import { useStore } from '@/lib/store';

function Gallery({ pro }: { pro: Pro }) {
  const photos = pro.portfolio.filter((f) => f.approved);
  const [i, setI] = useState(0);
  if (!photos.length) return <Empty title="Sin fotos aprobadas todavía" />;
  const cur = photos[Math.min(i, photos.length - 1)]!;
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[64px_minmax(0,1fr)]">
      <ul className="order-2 flex gap-2 overflow-x-auto sm:order-1 sm:flex-col">
        {photos.map((f, k) => (
          <li key={f.id}>
            <button aria-label={`Ver foto: ${f.caption}`} aria-pressed={k === i} onClick={() => setI(k)} className={`block w-16 overflow-hidden rounded border-2 ${k === i ? 'border-brand' : 'border-transparent hover:border-line'}`}>
              <Photo src={f.src} alt="" ratio="1 / 1" label={false} />
            </button>
          </li>
        ))}
      </ul>
      <figure className="order-1 sm:order-2">
        <Photo src={cur.src} alt={cur.caption} priority className="rounded-[var(--radius-box)]" />
        <figcaption className="mt-1 text-sm text-ink-soft">{cur.caption}</figcaption>
      </figure>
    </div>
  );
}

function Opinions({ pro }: { pro: Pro }) {
  const { state } = useStore();
  const reviews = state.reviews.filter((r) => r.proId === pro.id && !r.hidden);
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, count: reviews.filter((r) => r.rating === n).length }));
  return (
    <section aria-labelledby="opiniones" className="box p-4 sm:p-6">
      <h2 id="opiniones" className="mb-1 text-xl font-semibold">
        Opiniones
      </h2>
      <p className="mb-4 text-xs text-ink-soft">Solo pueden opinar clientas que contrataron y terminaron el servicio. Las de esta demo son de muestra.</p>
      {reviews.length === 0 ? (
        <p className="text-sm text-ink-soft">Todavía no tiene opiniones.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
          <div>
            <p className="price text-5xl">{pro.rating?.toFixed(1).replace('.', ',')}</p>
            <Stars rating={pro.rating} size="lg" />
            <p className="text-xs text-ink-soft">{pro.reviewCount} calificaciones en total</p>
            <ul className="mt-3 space-y-1" aria-label="Opiniones mostradas por estrellas">
              {dist.map((d) => (
                <li key={d.n} className="flex items-center gap-2 text-xs">
                  <span className="w-3">{d.n}</span>
                  <span className="h-1.5 flex-1 rounded bg-line">
                    <span className="block h-1.5 rounded bg-brand" style={{ width: `${reviews.length ? (d.count / reviews.length) * 100 : 0}%` }} />
                  </span>
                  <span className="w-4 text-right text-ink-soft">{d.count}</span>
                </li>
              ))}
            </ul>
          </div>
          <ul className="divide-y divide-line">
            {reviews.map((r) => (
              <li key={r.id} className="py-3 first:pt-0">
                <Stars rating={r.rating} />
                <p className="mt-1 text-sm">{r.comment}</p>
                <p className="mt-1 text-xs text-ink-soft">
                  {r.author} · {r.createdAt}
                  {r.withPhoto && ' · subió foto del resultado'}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Questions({ pro }: { pro: Pro }) {
  const { state, ask } = useStore();
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);
  const qs = state.questions.filter((q) => q.proId === pro.id);
  const answered = qs.filter((q) => q.answer);
  const mine = qs.filter((q) => !q.answer);
  const tooPersonal = /\+?\d[\d\s]{7,}|@|whats/i.test(text);
  return (
    <section id="preguntas" aria-labelledby="preguntas-h" className="box p-4 sm:p-6">
      <h2 id="preguntas-h" className="mb-3 text-xl font-semibold">
        Preguntas
      </h2>
      <form
        className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim().length < 8 || tooPersonal) return;
          ask(pro.id, text.trim());
          setText('');
          setSent(true);
        }}
      >
        <div className="flex-1">
          <Field label={`Pregúntale a ${pro.name.split(' ')[0]}`} htmlFor="ask" hint="No compartas teléfonos ni correos: la conversación queda aquí para cuidarte.">
            <input id="ask" className="field" maxLength={300} value={text} onChange={(e) => { setText(e.target.value); setSent(false); }} placeholder="Por ejemplo: ¿traes pestañas para todas?" />
          </Field>
        </div>
        <Button type="submit" disabled={text.trim().length < 8 || tooPersonal} className="sm:mb-5">
          Preguntar
        </Button>
      </form>
      {tooPersonal && <p role="alert" className="-mt-3 mb-4 text-sm text-bad">Quita el teléfono o correo de la pregunta.</p>}
      {sent && <p role="status" className="-mt-3 mb-4 text-sm text-ok">Enviamos tu pregunta. Te avisamos cuando responda.</p>}
      {qs.length === 0 ? (
        <p className="text-sm text-ink-soft">Nadie ha preguntado todavía.</p>
      ) : (
        <ul className="space-y-4">
          {[...answered, ...mine].map((q) => (
            <li key={q.id} className="text-sm">
              <p>{q.text}</p>
              {q.answer ? <p className="mt-1 border-l-2 border-line pl-3 text-ink-soft">{q.answer}</p> : <p className="mt-1 text-xs text-ink-soft">Esperando respuesta</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Adicionales de cada persona; cambian el total y la hora de llegada al instante. */
function ExtrasPicker({ pro, lines }: { pro: Pro; lines: { participantId: string; category: ServiceCategoryId }[] }) {
  const { state, setDraft } = useStore();
  const q = state.draft;
  if (!q) return null;
  const groups = q.participants.flatMap((p) => {
    const extras = pro.services.filter((s) => s.published && lines.some((l) => l.participantId === p.id && l.category === s.category)).flatMap((s) => detailsOf(s).extras);
    return extras.length ? [{ p, extras }] : [];
  });
  if (!groups.length) return null;
  return (
    <details className="rounded-[var(--radius-box)] border border-line px-3">
      <summary className="flex min-h-11 items-center text-sm font-semibold">Sumar adicionales</summary>
      <div className="space-y-3 pb-3">
        {groups.map(({ p, extras }) => (
          <fieldset key={p.id}>
            <legend className="text-sm font-medium">{p.label}</legend>
            {extras.map((x) => (
              <label key={x.id} className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-[var(--color-brand)]"
                  checked={!!p.extras?.includes(x.id)}
                  onChange={(e) => {
                    const rest = (p.extras ?? []).filter((id) => id !== x.id);
                    setDraft({ ...q, participants: q.participants.map((o) => (o.id === p.id ? { ...o, extras: e.target.checked ? [...rest, x.id] : rest } : o)) });
                  }}
                />
                <span className="flex-1">{x.name}{x.minutes > 0 && <span className="text-ink-soft"> (+{x.minutes} min)</span>}</span>
                <span>{clp(x.priceClp)}</span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>
    </details>
  );
}

function BuyBox({ pro }: { pro: Pro }) {
  const { state, assign } = useStore();
  const router = useRouter();
  const q = state.draft;
  const lines = q ? linesFor(pro, eventLines(q)) : [];
  const r = useMemo(() => (q && lines.length ? evaluate(pro, subQuery(q, new Set(lines.map((l) => l.key))), state.calendar) : null), [q, lines, pro, state.calendar]);
  const takenByOthers = lines.filter((l) => state.assignments[l.key] && state.assignments[l.key] !== pro.id).length;
  const already = lines.length > 0 && lines.every((l) => state.assignments[l.key] === pro.id);
  const from = fromPrice(pro);

  return (
    <Box as="aside" className="space-y-4 border border-line">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">{shortName(pro.name)}</h1>
          <p className="text-sm text-ink-soft">{pro.headline}</p>
        </div>
        <FavoriteButton proId={pro.id} className="shrink-0 border border-line shadow-none" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Stars rating={pro.rating} count={pro.reviewCount} />
        {pro.verification === 'verified' && <Badge tone="ok">Verificada</Badge>}
      </div>
      <ReputationBar pro={pro} />
      {pro.isSample && (
        <p className="rounded-[var(--radius-box)] bg-warn-soft p-3 text-sm">
          <strong>Perfil de muestra.</strong> Sirve para ver precios y horarios, pero no recibe reservas. Si lo sumas a tu evento, al pagar te pediremos cambiarlo por una profesional real.
        </p>
      )}

      {!q && (
        <>
          {from !== null && (
            <div>
              <p className="text-sm text-ink-soft">Desde</p>
              <p className="price text-4xl">{clp(from)}</p>
              <p className="text-sm text-ink-soft">por persona</p>
            </div>
          )}
          <p className="text-sm">Arma tu evento para ver el precio total con traslado y a qué hora llega.</p>
          <LinkButton href="/evento" className="w-full">
            Armar mi evento
          </LinkButton>
        </>
      )}

      {q && lines.length === 0 && <p className="rounded-[var(--radius-box)] bg-page p-3 text-sm">No ofrece ninguno de los servicios de tu evento.</p>}

      {q && lines.length > 0 && <ExtrasPicker pro={pro} lines={lines} />}

      {q && r && !r.ok && (
        <p className="rounded-[var(--radius-box)] bg-warn-soft p-3 text-sm text-warn">
          No disponible para tu evento del {q.date}: {REJECTION_LABEL[r.reason].toLowerCase()}.
        </p>
      )}

      {q && r?.ok && (
        <>
          <div>
            <p className="text-sm text-ink-soft">
              Para {lines.length} de {eventLines(q).length} servicios de tu evento
            </p>
            <p className="price text-4xl">{clp(r.match.price.totalClp)}</p>
            <p className="text-sm text-ink-soft">Reservas con {clp(r.match.price.depositClp)}</p>
          </div>
          <ul className="space-y-0.5 text-sm text-ink-soft">
            {r.match.price.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span>{l.label}</span>
                <span>{clp(l.amountClp)}</span>
              </li>
            ))}
          </ul>
          <p className="rounded-[var(--radius-box)] bg-brand-soft p-3 text-sm">
            Llega <strong>{fmtMinutes(r.match.plan.arrivalMin)}</strong>, comienza {fmtMinutes(r.match.plan.startMin)} y quedan listas a las <strong>{q.readyBy}</strong>.
          </p>
          <Timeline lanes={r.match.plan.lanes} arrivalMin={r.match.plan.arrivalMin} readyMin={r.match.plan.endMin} />
          {already ? (
            <LinkButton href="/evento" className="w-full">
              Ya está en tu evento: ver resumen
            </LinkButton>
          ) : (
            <Button
              className="w-full"
              onClick={() => {
                assign(lines.map((l) => l.key), pro.id);
                router.push('/evento');
              }}
            >
              Agregar a mi evento
            </Button>
          )}
          {takenByOthers > 0 && !already && <p className="text-xs text-ink-soft">Reemplaza a otra profesional en {takenByOthers} {takenByOthers === 1 ? 'servicio' : 'servicios'}.</p>}
        </>
      )}

      <ul className="space-y-1 border-t border-line pt-3 text-sm text-ink-soft">
        <li>Atiende en: {pro.venueTypes.map(venueLabel).join(', ').toLowerCase()}</li>
        <li>{pro.teamSize > 1 ? `Va con equipo de ${pro.teamSize} personas` : 'Trabaja sola'}, hasta {pro.maxPeople} personas por evento</li>
        <li>Reserva con al menos {pro.minNoticeHours >= 48 ? `${Math.round(pro.minNoticeHours / 24)} días` : `${pro.minNoticeHours} horas`} de anticipación</li>
        <li>Devolución del 100% si cancelas más de 7 días antes</li>
      </ul>
    </Box>
  );
}

function ProPage({ slug }: { slug: string }) {
  const { state, ready } = useStore();
  const sp = useSearchParams();
  const highlight = sp.get('servicio');
  const pro = state.pros.find((p) => p.slug === slug);
  if (!ready) return <Loading label="Cargando la profesional…" />;
  if (!pro || (pro.verification !== 'verified' && state.role === 'client'))
    return (
      <Container className="py-10">
        <Empty title="No encontramos a esta profesional" action={<LinkButton href="/buscar">Ver otras profesionales</LinkButton>}>
          Puede que ya no esté disponible o que su cuenta esté en revisión.
        </Empty>
      </Container>
    );

  return (
    <Container className="pb-6">
      <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Buscar', href: '/buscar' }, { label: shortName(pro.name) }]} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <Box>
            <Gallery pro={pro} />
          </Box>
          <div className="lg:hidden">
            <BuyBox pro={pro} />
          </div>
          <Box as="section">
            <h2 className="mb-2 text-xl font-semibold">Sobre {pro.name.split(' ')[0]}</h2>
            <p>{pro.bio}</p>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-ink-soft">Experiencia</dt>
              <dd>{pro.yearsExperience} años</dd>
              <dt className="text-ink-soft">Especialidades</dt>
              <dd>{pro.specialties.join(', ')}</dd>
              <dt className="text-ink-soft">Marcas</dt>
              <dd>{pro.brands.join(', ')}</dd>
              <dt className="text-ink-soft">Trae</dt>
              <dd>{SPACE_NEEDS.filter((s) => pro.kit[s.id] !== undefined).map((s) => `${s.kitItem.toLowerCase()}${pro.kit[s.id] ? ` (${clp(pro.kit[s.id]!)})` : ''}`).join(', ') || 'Nada adicional'}</dd>
            </dl>
          </Box>
          <Box as="section">
            <h2 className="mb-3 text-xl font-semibold">Servicios y precios</h2>
            <div className="divide-y divide-line">
              {pro.services.filter((s) => s.published).map((s) => <ServiceCard key={s.id} pro={pro} service={s} open={highlight === s.category} />)}
              {pro.trial.offered && (
                <div className="flex justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold">Prueba de novia</p>
                    <p className="text-sm text-ink-soft">{pro.trial.requiredForBridal ? 'Obligatoria para servicios de novia' : 'Opcional'}</p>
                  </div>
                  <p className="text-lg">{pro.trial.priceClp ? clp(pro.trial.priceClp) : 'Incluida'}</p>
                </div>
              )}
            </div>
            {pro.earlyStartSurchargePct > 0 && <p className="mt-3 text-xs text-ink-soft">Si empieza antes de las 7:00 suma {pro.earlyStartSurchargePct}% a los servicios.</p>}
          </Box>
          <Box as="section">
            <h2 className="mb-3 text-xl font-semibold">Dónde va</h2>
            <CoverageView coverage={pro.coverage} highlight={state.draft?.commune} />
          </Box>
          <Opinions pro={pro} />
          <Questions pro={pro} />
        </div>
        <div className="hidden lg:sticky lg:top-4 lg:block lg:self-start">
          <BuyBox pro={pro} />
        </div>
      </div>
    </Container>
  );
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return (
    <Suspense fallback={<Loading label="Cargando la profesional…" />}>
      <ProPage slug={slug} />
    </Suspense>
  );
}
