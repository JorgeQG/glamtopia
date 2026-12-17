'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Container, Crumbs, Empty, Loading } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function Notifications() {
  const { state, ready, markRead } = useStore();
  const role = state.role;
  const mine = state.notifications.filter((n) => n.to === role && (role !== 'pro' || n.proId === state.currentProId));
  const unreadIds = mine.filter((n) => !n.read).map((n) => n.id);

  // Se marcan leídas al salir de la página, para que al entrar se distingan las nuevas.
  useEffect(() => () => markRead(role, role === 'pro' ? state.currentProId : undefined), [role, state.currentProId, markRead]);

  if (!ready) return <Loading label="Cargando notificaciones…" />;
  return (
    <Container className="max-w-3xl pb-6">
      <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Notificaciones' }]} />
      <h1 className="mb-3 text-2xl font-semibold">Notificaciones</h1>
      {mine.length === 0 ? (
        <Empty title="No tienes notificaciones">Aquí te avisamos cuando confirmen una reserva, te escriban o haya que pagar el saldo.</Empty>
      ) : (
        <ul className="box divide-y divide-line">
          {mine.map((n) => (
            <li key={n.id}>
              <Link href={n.href} className="flex min-h-14 items-start gap-3 p-4 hover:bg-page">
                <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${unreadIds.includes(n.id) ? 'bg-brand' : 'bg-transparent'}`} />
                <span className="flex-1">
                  <span className={unreadIds.includes(n.id) ? 'font-semibold' : ''}>{n.text}</span>
                  {unreadIds.includes(n.id) && <span className="sr-only"> (nueva)</span>}
                  <span className="block text-xs text-ink-soft">{new Date(n.at).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}
