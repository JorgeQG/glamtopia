'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { BookingFacts, CalendarButton, Chat, StatusBadge, StatusTracker } from '@/components/booking-summary';
import { shortName } from '@/components/cards';
import { Timeline } from '@/components/timeline';
import { Box, Button, Container, Crumbs, Empty, Field, LinkButton, Loading } from '@/components/ui';
import { clp, refundRate } from '@/lib/domain/pricing';
import type { Booking, IncidentKind } from '@/lib/domain/types';
import { DEMO_CLIENT } from '@/lib/data/seed';
import { useStore } from '@/lib/store';

const INCIDENTS: { id: IncidentKind; label: string }[] = [
  { id: 'allergic_reaction', label: 'Reacción alérgica o irritación' },
  { id: 'late_arrival', label: 'Llegó tarde y no alcanzamos' },
  { id: 'no_show', label: 'No llegó' },
  { id: 'result_not_as_agreed', label: 'El resultado no fue lo acordado' },
  { id: 'damage', label: 'Daño en el lugar o en la ropa' },
];

function daysUntil(b: Booking) {
  return (new Date(`${b.query.date}T12:00:00`).getTime() - Date.now()) / 86_400_000;
}

function Cancel({ b }: { b: Booking }) {
  const { cancelByClient } = useStore();
  const [open, setOpen] = useState(false);
  const rate = refundRate(daysUntil(b), 'client');
  const paid = b.price.depositClp + (b.balancePaid ? b.price.balanceClp : 0);
  if (!open)
    return (
      <Button variant="danger" onClick={() => setOpen(true)}>
        Cancelar reserva
      </Button>
    );
  return (
    <div role="alertdialog" aria-labelledby="cancel-t" className="w-full rounded-[var(--radius-box)] border border-bad/40 bg-bad-soft p-4">
      <p id="cancel-t" className="font-semibold text-bad">
        ¿Cancelar {b.code}?
      </p>
      <p className="mt-1 text-sm">
        {rate === 1
          ? `Faltan más de 7 días: te devolvemos todo lo pagado (${clp(paid)}).`
          : `Faltan 7 días o menos: pierdes el abono de ${clp(b.price.depositClp)}${b.balancePaid ? ` y te devolvemos el saldo de ${clp(b.price.balanceClp)}` : ''}.`}{' '}
        No se puede deshacer.
      </p>
      <div className="mt-3 flex gap-2">
        <Button variant="danger" onClick={() => cancelByClient(b.id)}>
          Sí, cancelar
        </Button>
        <Button variant="outline" onClick={() => setOpen(false)} autoFocus>
          No, mantenerla
        </Button>
      </div>
    </div>
  );
}

function ReviewForm({ b }: { b: Booking }) {
  const { review } = useStore();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [photo, setPhoto] = useState(false);
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (rating && comment.trim().length >= 10) review(b.id, rating, comment.trim(), photo);
      }}
    >
      <h2 className="text-lg font-semibold">¿Cómo te fue?</h2>
      <fieldset>
        <legend className="mb-1 text-sm">Calificación</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`} aria-pressed={rating === n} onClick={() => setRating(n)} className={`flex h-11 w-11 items-center justify-center rounded text-2xl ${n <= rating ? 'text-brand' : 'text-[#c9c3c6]'} hover:bg-brand-soft`}>
              ★
            </button>
          ))}
        </div>
      </fieldset>
      <Field label="Tu opinión" htmlFor="rev" hint="Al menos 10 caracteres. Se publica con tu nombre y la inicial de tu apellido.">
        <textarea id="rev" className="field" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
      </Field>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={photo} onChange={(e) => setPhoto(e.target.checked)} />
        Agregar foto del resultado (todas las que aparecen dieron permiso)
      </label>
      <Button type="submit" disabled={!rating || comment.trim().length < 10}>
        Publicar opinión
      </Button>
    </form>
  );
}

export default function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const store = useStore();
  const { state, ready } = store;
  const [issue, setIssue] = useState<IncidentKind | null>(null);
  const [issueText, setIssueText] = useState('');
  if (!ready) return <Loading label="Cargando la reserva…" />;
  const b = state.bookings.find((x) => x.id === id && x.clientId === DEMO_CLIENT.id);
  if (!b)
    return (
      <Container className="py-10">
        <Empty title="No encontramos esta reserva" action={<LinkButton href="/cuenta">Ver mis reservas</LinkButton>} />
      </Container>
    );
  const pro = state.pros.find((p) => p.id === b.proId)!;
  const siblings = state.bookings.filter((x) => x.eventId === b.eventId && x.id !== b.id);
  const live = ['confirmed', 'acknowledged', 'trial_pending'].includes(b.status);
  const reviewed = state.reviews.some((r) => r.bookingId === b.id);

  return (
    <Container className="max-w-4xl pb-6">
      <Crumbs items={[{ label: 'Mis reservas', href: '/cuenta' }, { label: b.code }]} />
      <div className="space-y-4">
        <Box>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-semibold">
              Reserva con <Link href={`/profesional/${pro.slug}`} className="link">{shortName(pro.name)}</Link>
            </h1>
            <StatusBadge b={b} />
          </div>
          <StatusTracker b={b} />
        </Box>

        {(b.proArrivedAt && b.status === 'acknowledged') || b.status === 'in_progress' || live || b.status === 'completed' ? (
          <Box className="space-y-3">
            {b.status === 'trial_pending' && <p className="rounded-[var(--radius-box)] bg-warn-soft p-3 text-sm text-warn">{b.trialDate ? `Tu prueba de novia es el ${b.trialDate}.` : 'Tu profesional exige prueba de novia. Coordinen la fecha por los mensajes de abajo.'}</p>}
            {b.proArrivedAt && b.status === 'acknowledged' && <p className="rounded-[var(--radius-box)] bg-ok-soft p-3 text-sm text-ok">Tu profesional marcó que llegó.</p>}
            <div className="flex flex-wrap gap-2">
              {live && !b.balancePaid && <Button onClick={() => store.payBalance(b.id)}>Pagar saldo de {clp(b.price.balanceClp)}</Button>}
              {b.status === 'acknowledged' && (
                <Button variant="secondary" disabled={!b.balancePaid} onClick={() => store.confirmStart(b.id)}>
                  Confirmar que llegó y comenzar
                </Button>
              )}
              {b.status === 'in_progress' && <Button onClick={() => store.complete(b.id)}>Sí, terminamos</Button>}
              {(b.status === 'in_progress' || b.status === 'completed') && !issue && (
                <Button variant="outline" onClick={() => setIssue('allergic_reaction')}>
                  Hubo un problema
                </Button>
              )}
              {live && <CalendarButton b={b} title={`Glamtopía con ${shortName(pro.name)}`} />}
              {live && <Cancel b={b} />}
            </div>
            {b.status === 'acknowledged' && !b.balancePaid && <p className="text-xs text-ink-soft">Para comenzar el día del evento tiene que estar pagado el saldo.</p>}
            {issue && (
              <form
                className="space-y-3 rounded-[var(--radius-box)] border border-line p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (issueText.trim().length >= 10) store.reportIncident(b.id, issue, issueText.trim());
                }}
              >
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">¿Qué pasó?</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {INCIDENTS.map((i) => (
                      <button type="button" key={i.id} className="chip" aria-pressed={issue === i.id} onClick={() => setIssue(i.id)}>
                        {i.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                {issue === 'allergic_reaction' && <p className="text-sm text-bad">Si hay hinchazón o dificultad para respirar, busca atención médica antes de escribirnos.</p>}
                <Field label="Cuéntanos" htmlFor="issue" hint="Al menos 10 caracteres. Después puedes mandar fotos por mensaje.">
                  <textarea id="issue" className="field" rows={3} value={issueText} onChange={(e) => setIssueText(e.target.value)} />
                </Field>
                <div className="flex gap-2">
                  <Button type="submit" variant="danger" disabled={issueText.trim().length < 10}>
                    Enviar al equipo
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setIssue(null)}>
                    Cancelar
                  </Button>
                </div>
              </form>
            )}
          </Box>
        ) : null}

        {b.status === 'completed' && !reviewed && (
          <Box>
            <ReviewForm b={b} />
          </Box>
        )}
        {b.status === 'completed' && reviewed && <p className="box p-4 text-sm text-ok">Gracias, tu opinión ya está publicada.</p>}
        {b.incident && (
          <Box>
            <h2 className="mb-1 text-lg font-semibold">Incidente</h2>
            <p className="text-sm">{b.incident.description}</p>
            <p className="mt-1 text-sm text-ink-soft">{b.incident.resolution ? `Resolución del equipo: ${b.incident.resolution}` : 'El equipo lo está revisando y te escribirá.'}</p>
          </Box>
        )}

        <Box>
          <h2 className="mb-3 text-lg font-semibold">Detalle</h2>
          <BookingFacts b={b} />
          {b.lanes.length > 0 && (
            <div className="mt-4">
              <h3 className="mb-2 font-semibold">Cronograma del día</h3>
              <Timeline lanes={b.lanes} arrivalMin={b.arrivalMin} readyMin={b.endMin} />
            </div>
          )}
          {siblings.length > 0 && (
            <p className="mt-4 text-sm">
              Mismo evento:{' '}
              {siblings.map((s, i) => (
                <span key={s.id}>
                  {i > 0 && ', '}
                  <Link className="link" href={`/cuenta/reserva/${s.id}`}>
                    {s.code} con {shortName(state.pros.find((p) => p.id === s.proId)?.name ?? '')}
                  </Link>
                </span>
              ))}
            </p>
          )}
        </Box>

        <Box>
          <Chat b={b} me="client" />
        </Box>
      </div>
    </Container>
  );
}
