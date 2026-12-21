'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { shortName } from '@/components/cards';
import { EventForm } from '@/components/event-form';
import { fmtDate } from '@/components/booking-summary';
import { Timeline } from '@/components/timeline';
import { Avatar, Badge, Box, Button, Container, Crumbs, LinkButton, Loading, Stars } from '@/components/ui';
import { categoryLabel, SERVICE_CATEGORIES, venueLabel, type ServiceCategoryId } from '@/lib/domain/catalog';
import { eventLines, eventTotal, linesFor, planEvent, subQuery, unassigned, type EventLine } from '@/lib/domain/event';
import { isListed } from '@/lib/domain/listings';
import { clp } from '@/lib/domain/pricing';
import { fmtMinutes } from '@/lib/domain/schedule';
import { evaluate, REJECTION_LABEL } from '@/lib/domain/search';
import type { EventQuery, Pro } from '@/lib/domain/types';
import { EVENT_TEMPLATES } from '@/lib/data/templates';
import { useStore } from '@/lib/store';

function fromTemplate(id: string | null, base: EventQuery | null): EventQuery | null {
  const t = EVENT_TEMPLATES.find((x) => x.id === id);
  if (!t) return null;
  const d = new Date();
  d.setDate(d.getDate() + 42 + ((6 - d.getDay() + 7) % 7));
  return {
    venueType: t.venueType,
    commune: base?.commune ?? 'Las Condes',
    date: base?.date ?? d.toISOString().slice(0, 10),
    readyBy: t.readyBy,
    participants: t.people.map((p, i) => ({ id: `t${Date.now()}${i}`, label: p.label, services: p.services, hairLength: p.hairLength ?? 'medium' })),
    missingSpace: [],
    wantsTrial: t.people.some((p) => p.label === 'Novia'),
  };
}

const groupOf = (c: ServiceCategoryId) => SERVICE_CATEGORIES.find((x) => x.id === c)?.group ?? '';

interface Candidate {
  pro: Pro;
  lines: EventLine[];
  result: ReturnType<typeof evaluate>;
}

function CandidateCard({ c, onPick }: { c: Candidate; onPick: () => void }) {
  const ok = c.result.ok;
  return (
    <li className="box flex flex-col gap-3 border border-line p-4">
      <div className="flex items-start gap-3">
        <Avatar name={c.pro.name} />
        <div className="min-w-0 flex-1">
          <Link href={`/profesional/${c.pro.slug}`} className="link font-semibold">
            {shortName(c.pro.name)}
          </Link>
          <p className="truncate text-sm text-ink-soft">{c.pro.headline}</p>
          <Stars rating={c.pro.rating} count={c.pro.reviewCount} />
        </div>
        {ok && c.result.ok && (
          <div className="text-right">
            <p className="price text-2xl">{clp(c.result.match.price.totalClp)}</p>
            <p className="text-xs text-ink-soft">por {c.lines.length} {c.lines.length === 1 ? 'servicio' : 'servicios'}</p>
          </div>
        )}
      </div>
      <p className="text-sm">
        <span className="text-ink-soft">Haría:</span> {c.lines.map((l) => `${l.label} (${categoryLabel(l.category).toLowerCase()})`).join(', ')}
      </p>
      {c.pro.isSample && <p className="text-xs text-ink-soft">Perfil de muestra: sirve para ver precios, pero no recibe reservas.</p>}
      {c.result.ok && <Timeline compact lanes={c.result.match.plan.lanes} arrivalMin={c.result.match.plan.arrivalMin} readyMin={c.result.match.plan.endMin} />}
      <Button variant="secondary" onClick={onPick} className="self-start">
        Elegir a {c.pro.name.split(' ')[0]} para {c.lines.length === 1 ? 'este servicio' : `estos ${c.lines.length}`}
      </Button>
    </li>
  );
}

function EventPage() {
  const store = useStore();
  const { state, ready, assign, unassignPro, clearEvent } = store;
  const sp = useSearchParams();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const template = fromTemplate(sp.get('plantilla'), state.draft);
  const q = state.draft;

  const parts = useMemo(() => (q ? planEvent(state.pros, q, state.assignments, state.calendar) : []), [q, state.pros, state.assignments, state.calendar]);
  const missing = useMemo(() => (q ? unassigned(q, state.assignments) : []), [q, state.assignments]);

  const candidates = useMemo(() => {
    if (!q || !missing.length) return { all: [] as Candidate[], partial: [] as Candidate[], rejected: [] as { pro: Pro; reason: string }[] };
    const all: Candidate[] = [];
    const partial: Candidate[] = [];
    const rejected: { pro: Pro; reason: string }[] = [];
    for (const pro of state.pros.filter(isListed)) {
      if (Object.values(state.assignments).includes(pro.id)) continue;
      const lines = linesFor(pro, missing);
      if (!lines.length) continue;
      const result = evaluate(pro, subQuery(q, new Set(lines.map((l) => l.key))), state.calendar);
      if (!result.ok) {
        rejected.push({ pro, reason: REJECTION_LABEL[result.reason] });
        continue;
      }
      (lines.length === missing.length ? all : partial).push({ pro, lines, result });
    }
    const byScore = (a: Candidate, b: Candidate) => (b.result.ok ? b.result.match.score : 0) - (a.result.ok ? a.result.match.score : 0);
    return { all: all.sort(byScore), partial: partial.sort((a, b) => b.lines.length - a.lines.length || byScore(a, b)), rejected };
  }, [q, missing, state.pros, state.assignments, state.calendar]);

  if (!ready) return <Loading label="Cargando tu evento…" />;

  if (!q || editing || (template && !q)) {
    return (
      <Container className="max-w-3xl pb-6">
        <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Mi evento' }]} />
        <Box>
          <h1 className="mb-1 text-2xl font-semibold">{q ? 'Editar mi evento' : 'Arma tu evento'}</h1>
          <p className="mb-5 text-sm text-ink-soft">Con esto calculamos quién llega a tiempo para todas y el precio total.</p>
          <EventForm
            key={sp.get('plantilla') ?? 'x'}
            initial={template ?? q}
            onSaved={() => {
              setEditing(false);
              router.replace('/evento');
            }}
          />
        </Box>
      </Container>
    );
  }

  const total = eventTotal(parts);
  const lines = eventLines(q);
  const assignedTo = (l: EventLine) => state.pros.find((p) => p.id === state.assignments[l.key]);
  const canPay = total.ok && missing.length === 0;

  return (
    <Container className="pb-6">
      <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Mi evento' }]} />
      {template && (
        <p className="mb-3 flex flex-wrap items-center gap-3 rounded-[var(--radius-box)] bg-warn-soft p-3 text-sm text-warn">
          Ya tienes un evento armado. ¿Reemplazarlo por la plantilla “{EVENT_TEMPLATES.find((t) => t.id === sp.get('plantilla'))?.label}”?
          <Button
            variant="outline"
            onClick={() => {
              store.setDraft(template);
              router.replace('/evento');
            }}
          >
            Reemplazar
          </Button>
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Box>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h1 className="text-2xl font-semibold">Mi evento</h1>
                <p className="text-sm text-ink-soft">
                  <span>{fmtDate(q.date, true)}</span> · {venueLabel(q.venueType)} en {q.commune} · todas listas a las <strong className="text-ink">{q.readyBy}</strong>
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setEditing(true)}>
                  Editar
                </Button>
                <Button variant="danger" onClick={() => confirm('¿Borrar el evento y las profesionales elegidas?') && clearEvent()}>
                  Vaciar
                </Button>
              </div>
            </div>
            <ul className="mt-4 divide-y divide-line">
              {q.participants.map((p) => (
                <li key={p.id} className="py-3">
                  <p className="font-semibold">{p.label}</p>
                  <ul className="mt-1 space-y-1">
                    {lines
                      .filter((l) => l.participantId === p.id)
                      .map((l) => {
                        const pro = assignedTo(l);
                        return (
                          <li key={l.key} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span>{categoryLabel(l.category)}</span>
                            {pro ? <Badge tone="ok">Con {shortName(pro.name)}</Badge> : <Badge tone="warn">Falta elegir profesional</Badge>}
                          </li>
                        );
                      })}
                  </ul>
                </li>
              ))}
            </ul>
          </Box>

          {missing.length > 0 && (
            <Box as="section">
              <h2 className="text-xl font-semibold">Elige quién lo hace</h2>
              <p className="mb-4 text-sm text-ink-soft">
                Faltan {missing.length} {missing.length === 1 ? 'servicio' : 'servicios'}. Puedes elegir una profesional para todo o repartir (por ejemplo, uñas con otra).
              </p>
              {candidates.all.length > 0 && (
                <>
                  <h3 className="mb-2 font-semibold">Hacen todo lo que falta</h3>
                  <ul className="mb-6 grid gap-3">
                    {candidates.all.map((c) => (
                      <CandidateCard key={c.pro.id} c={c} onPick={() => assign(c.lines.map((l) => l.key), c.pro.id)} />
                    ))}
                  </ul>
                </>
              )}
              {candidates.partial.length > 0 && (
                <>
                  <h3 className="mb-2 font-semibold">Hacen una parte</h3>
                  <ul className="grid gap-3">
                    {candidates.partial.map((c) => (
                      <CandidateCard key={c.pro.id} c={c} onPick={() => assign(c.lines.map((l) => l.key), c.pro.id)} />
                    ))}
                  </ul>
                </>
              )}
              {candidates.all.length + candidates.partial.length === 0 && (
                <p className="rounded-[var(--radius-box)] bg-warn-soft p-3 text-sm text-warn">
                  Nadie disponible puede hacer {[...new Set(missing.map((l) => groupOf(l.category).toLowerCase()))].join(' ni ')} para ese día y hora. Prueba otra hora de “listas a las”, otra fecha o quita ese servicio.
                </p>
              )}
              {candidates.rejected.length > 0 && (
                <details className="mt-4 text-sm">
                  <summary className="link min-h-9 py-1">Por qué no aparecen otras {candidates.rejected.length}</summary>
                  <ul className="mt-2 space-y-1 text-ink-soft">
                    {candidates.rejected.map((r) => (
                      <li key={r.pro.id}>
                        {shortName(r.pro.name)}: {r.reason.toLowerCase()}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </Box>
          )}
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <Box className="shadow-[0_6px_16px_rgb(0_0_0/0.10)]">
            <h2 className="mb-3 text-lg font-semibold">Resumen</h2>
            {parts.length === 0 ? (
              <p className="text-sm text-ink-soft">Todavía no eliges profesionales.</p>
            ) : (
              <ul className="space-y-3">
                {parts.map((part) => (
                  <li key={part.pro.id} className="border-b border-line pb-3 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{shortName(part.pro.name)}</p>
                        <p className="text-ink-soft">
                          {part.keys.length} {part.keys.length === 1 ? 'servicio' : 'servicios'}
                          {part.result.ok && ` · llega ${fmtMinutes(part.result.match.plan.arrivalMin)}`}
                        </p>
                      </div>
                      {part.result.ok ? <span>{clp(part.result.match.price.totalClp)}</span> : <Badge tone="bad">{REJECTION_LABEL[part.result.reason]}</Badge>}
                    </div>
                    <button className="link mt-1 min-h-9 text-xs" onClick={() => unassignPro(part.pro.id)}>
                      Quitar a {part.pro.name.split(' ')[0]}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-lg">
                <span>Total</span>
                <span className="font-semibold">{clp(total.totalClp)}</span>
              </div>
              <p className="flex justify-between text-sm text-ink-soft">
                <span>Para reservar (50%)</span>
                <span>{clp(total.depositClp)}</span>
              </p>
            </div>
            {canPay ? (
              <LinkButton href="/checkout" className="mt-4 w-full">
                Continuar con el pago
              </LinkButton>
            ) : (
              <>
                <Button className="mt-4 w-full" disabled>
                  Continuar con el pago
                </Button>
                <p className="mt-2 text-xs text-ink-soft">{missing.length ? `Elige profesional para ${missing.length} ${missing.length === 1 ? 'servicio' : 'servicios'}.` : 'Una profesional ya no puede con el horario; quítala y elige otra.'}</p>
              </>
            )}
            <p className="mt-3 text-xs text-ink-soft">Si eliges varias, las uñas se hacen primero y terminan antes de que llegue la maquilladora.</p>
          </Box>
        </aside>
      </div>
    </Container>
  );
}

export default function EventoPage() {
  return (
    <Suspense fallback={<Loading label="Cargando tu evento…" />}>
      <EventPage />
    </Suspense>
  );
}
