'use client';

import { use, useState } from 'react';
import { BookingFacts, CalendarButton, Chat, StatusBadge, StatusTracker, fmtDate } from '@/components/booking-summary';
import { Timeline } from '@/components/timeline';
import { Box, Button, Container, Crumbs, Empty, Field, LinkButton, Loading } from '@/components/ui';
import { SPACE_NEEDS, venueLabel } from '@/lib/domain/catalog';
import { useCurrentPro, useStore } from '@/lib/store';

export default function ProBooking({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const store = useStore();
  const pro = useCurrentPro();
  const [rejecting, setRejecting] = useState(false);
  const [trialDate, setTrialDate] = useState('');
  if (!store.ready) return <Loading label="Cargando la reserva…" />;
  const b = store.state.bookings.find((x) => x.id === id && x.proId === pro?.id);
  if (!b || !pro)
    return (
      <Container className="py-10">
        <Empty title="Esta reserva no es tuya o no existe" action={<LinkButton href="/panel?s=reservas">Ver mis reservas</LinkButton>} />
      </Container>
    );
  const needsTrial = b.query.wantsTrial && !b.trialDone && ['confirmed', 'acknowledged', 'trial_pending'].includes(b.status);
  const penalty = pro.penalties.length ? 'un recargo temporal en tu comisión' : 'una advertencia';

  return (
    <Container className="max-w-4xl pb-6">
      <Crumbs items={[{ label: 'Mi panel', href: '/panel' }, { label: 'Reservas', href: '/panel?s=reservas' }, { label: b.code }]} />
      <div className="space-y-4">
        <Box>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-semibold">{b.clientName}</h1>
            <StatusBadge b={b} />
          </div>
          <StatusTracker b={b} />
        </Box>

        {b.status === 'confirmed' && (
          <Box className="space-y-3">
            <h2 className="text-lg font-semibold">Confirma que recibiste la información</h2>
            <p className="text-sm">La clienta ya pagó. Tienes plazo hasta el final del {fmtDate(b.ackDeadline).toLowerCase()}. Si no confirmas, recibes una falta.</p>
            {!rejecting ? (
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => store.acknowledge(b.id)}>Confirmar reserva</Button>
                <Button variant="danger" onClick={() => setRejecting(true)}>No puedo atenderla</Button>
              </div>
            ) : (
              <div role="alertdialog" aria-labelledby="rej" className="rounded-[var(--radius-box)] border border-bad/40 bg-bad-soft p-4">
                <p id="rej" className="font-semibold text-bad">¿Rechazar {b.code}?</p>
                <p className="mt-1 text-sm">La clienta recibe el 100% de vuelta y tú recibes {penalty}. Tu reputación baja. No se puede deshacer.</p>
                <div className="mt-3 flex gap-2">
                  <Button variant="danger" onClick={() => store.reject(b.id)}>Sí, rechazar</Button>
                  <Button variant="outline" autoFocus onClick={() => setRejecting(false)}>Volver</Button>
                </div>
              </div>
            )}
          </Box>
        )}

        {needsTrial && (
          <Box className="space-y-3">
            <h2 className="text-lg font-semibold">Prueba de novia</h2>
            <p className="text-sm text-ink-soft">{pro.trial.requiredForBridal ? 'La exiges: sin ella no se puede comenzar el día del evento.' : 'La clienta la pidió.'} {b.trialDate && `Agendada para el ${b.trialDate}.`}</p>
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (trialDate) store.scheduleTrial(b.id, trialDate);
              }}
            >
              <Field label="Fecha de la prueba" htmlFor="trial">
                <input id="trial" type="date" className="field" min={new Date().toISOString().slice(0, 10)} max={b.query.date} value={trialDate} onChange={(e) => setTrialDate(e.target.value)} />
              </Field>
              <Button type="submit" variant="outline" disabled={!trialDate}>Agendar</Button>
              <Button type="button" disabled={!b.trialDate || b.status === 'confirmed'} onClick={() => store.trialDone(b.id)}>Marcar prueba realizada</Button>
            </form>
            {b.status === 'confirmed' && <p className="text-xs text-ink-soft">Primero confirma la reserva.</p>}
          </Box>
        )}

        {b.status === 'acknowledged' && (
          <Box className="space-y-2">
            <h2 className="text-lg font-semibold">El día del evento</h2>
            <p className={`text-sm ${b.balancePaid ? 'text-ok' : 'text-warn'}`}>{b.balancePaid ? 'Saldo pagado: puedes comenzar.' : 'La clienta todavía no paga el saldo: no comiences hasta que esté pagado.'}</p>
            <div className="flex flex-wrap gap-2">
              {!b.proArrivedAt ? <Button variant="secondary" onClick={() => store.arrived(b.id)}>Llegué</Button> : <p className="text-sm text-ok">Marcaste tu llegada. Espera que la clienta la confirme.</p>}
              <CalendarButton b={b} title={`Glamtopía: ${b.clientName}`} />
            </div>
          </Box>
        )}

        <Box>
          <h2 className="mb-3 text-lg font-semibold">Detalle</h2>
          <BookingFacts b={b} money="pro" />
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-[var(--radius-box)] bg-page p-3">
              <p className="font-semibold">Acceso</p>
              <p>{b.access.venueName || venueLabel(b.query.venueType)} · {b.access.address}</p>
              <p className="text-ink-soft">{[b.access.roomOrArea, b.access.onSiteContact && `te recibe: ${b.access.onSiteContact}`].filter(Boolean).join(' · ')}</p>
              {b.access.accessNotes && <p className="text-ink-soft">{b.access.accessNotes}</p>}
              {b.query.missingSpace.length > 0 && <p className="mt-1">Lleva: {b.query.missingSpace.map((s) => SPACE_NEEDS.find((x) => x.id === s)?.kitItem.toLowerCase()).join(', ')}</p>}
            </div>
            <div className={`rounded-[var(--radius-box)] p-3 ${b.beautyNotes.startsWith('ALERGIAS') || /alergia/i.test(b.beautyNotes) ? 'bg-warn-soft' : 'bg-page'}`}>
              <p className="font-semibold">Alergias y referencias</p>
              <p>{b.beautyNotes || 'Sin indicaciones.'}</p>
              {/alergia/i.test(b.beautyNotes) && <p className="mt-1 text-xs">Pide una prueba de parche antes del evento.</p>}
            </div>
          </div>
          {b.lanes.length > 0 && (
            <div className="mt-4">
              <h3 className="mb-2 font-semibold">Cronograma</h3>
              <Timeline lanes={b.lanes} arrivalMin={b.arrivalMin} readyMin={b.endMin} />
            </div>
          )}
        </Box>

        <Box>
          <Chat b={b} me="pro" />
        </Box>
      </div>
    </Container>
  );
}
