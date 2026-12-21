'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { fmtDate, StatusBadge } from '@/components/booking-summary';
import { shortName } from '@/components/cards';
import { Container, Crumbs, Empty, LinkButton, Loading, Photo, Tabs } from '@/components/ui';
import { categoryLabel } from '@/lib/domain/catalog';
import { clp } from '@/lib/domain/pricing';
import type { Booking } from '@/lib/domain/types';
import { photoFor } from '@/lib/data/photos';
import { useStore } from '@/lib/store';
import { SignInFirst } from '@/components/sign-in-first';

const LIVE = ['pending_payment', 'confirmed', 'acknowledged', 'trial_pending', 'in_progress', 'disputed'];

/** Lo próximo que tiene que hacer la clienta con esta reserva, en una línea. */
function nextStep(b: Booking): string {
  if (b.status === 'confirmed') return 'Esperando que la profesional confirme (hasta el final de mañana).';
  if (b.status === 'trial_pending') return b.trialDate ? `Prueba de novia el ${b.trialDate}.` : 'Falta agendar la prueba de novia.';
  if (b.status === 'acknowledged' && !b.balancePaid) return `Paga el saldo de ${clp(b.price.balanceClp)} el día del evento.`;
  if (b.status === 'acknowledged') return 'Todo listo para el día del evento.';
  if (b.status === 'in_progress') return 'En curso. Avísanos cuando terminen.';
  if (b.status === 'disputed') return 'El equipo está revisando el incidente.';
  return '';
}

function Row({ b }: { b: Booking }) {
  const { state } = useStore();
  const pro = state.pros.find((p) => p.id === b.proId);
  const reviewed = state.reviews.some((r) => r.bookingId === b.id);
  const services = b.query.participants.flatMap((p) => p.services);
  return (
    <li>
      <Link href={`/cuenta/reserva/${b.id}`} className="box lift grid grid-cols-[72px_minmax(0,1fr)] gap-3 p-3 sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:items-center sm:p-4">
        {pro && <Photo src={photoFor(pro, services[0])} alt="" ratio="1 / 1" label={false} className="rounded" />}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge b={b} />
            <span className="text-xs text-ink-soft">{b.code}</span>
          </div>
          <p className="mt-1 font-semibold">
            Con {pro ? shortName(pro.name) : 'profesional'} · <span>{fmtDate(b.query.date)}</span>
          </p>
          <p className="truncate text-sm text-ink-soft">
            {b.query.participants.length} {b.query.participants.length === 1 ? 'persona' : 'personas'}: {[...new Set(services.map(categoryLabel))].join(', ')}
          </p>
          <p className="mt-1 text-sm">{b.status === 'completed' && !reviewed ? <span className="text-brand-dark">Cuéntanos cómo te fue.</span> : nextStep(b)}</p>
        </div>
        <p className="col-span-2 text-right sm:col-span-1">{clp(b.price.totalClp)}</p>
      </Link>
    </li>
  );
}

function Account() {
  const { state, ready } = useStore();
  const sp = useSearchParams();
  const [tab, setTab] = useState<'next' | 'past'>('next');
  if (!ready) return <Loading label="Cargando tus reservas…" />;
  if (!state.signedIn) return <SignInFirst next="/cuenta" />;
  const mine = state.bookings.filter((b) => b.clientId === state.userId);
  const next = mine.filter((b) => LIVE.includes(b.status));
  const past = mine.filter((b) => !LIVE.includes(b.status));
  const list = tab === 'next' ? next : past;
  return (
    <Container className="max-w-4xl pb-6">
      <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Mis reservas' }]} />
      {sp.get('pagado') && (
        <p role="status" className="mb-4 rounded-[var(--radius-box)] bg-ok-soft p-4 text-ok">
          <strong>¡Listo, tu evento está reservado!</strong> Cada profesional tiene hasta el final de mañana para confirmar. Te avisamos en Notificaciones.
        </p>
      )}
      {sp.get('clave') && (
        <p role="status" className="mb-4 rounded-[var(--radius-box)] bg-ok-soft p-4 text-ok">
          <strong>Contraseña cambiada.</strong> La próxima vez ingresa con la nueva.
        </p>
      )}
      <h1 className="mb-3 text-2xl font-semibold">Mis reservas</h1>
      <Tabs label="Reservas" value={tab} onChange={setTab} items={[{ id: 'next', label: 'Próximas', count: next.length }, { id: 'past', label: 'Anteriores' }]} />
      {list.length === 0 ? (
        <Empty title={tab === 'next' ? 'No tienes reservas próximas' : 'Todavía no tienes reservas anteriores'} action={<LinkButton href="/evento">Armar un evento</LinkButton>}>
          {tab === 'next' ? 'Cuando reserves, aquí vas a ver el seguimiento y los mensajes con tu profesional.' : 'Aquí quedan las reservas realizadas o canceladas.'}
        </Empty>
      ) : (
        <ul className="space-y-2">
          {list.map((b) => (
            <Row key={b.id} b={b} />
          ))}
        </ul>
      )}
    </Container>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading label="Cargando tus reservas…" />}>
      <Account />
    </Suspense>
  );
}
