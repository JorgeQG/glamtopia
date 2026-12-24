'use client';

import { useState } from 'react';
import { STATUS_LABEL, STATUS_TONE } from '@/lib/domain/booking-state';
import { categoryLabel, venueLabel } from '@/lib/domain/catalog';
import { bookingIcs } from '@/lib/domain/ics';
import { clp } from '@/lib/domain/pricing';
import { fmtMinutes } from '@/lib/domain/schedule';
import type { Booking, Message, Participant } from '@/lib/domain/types';
import { useStore } from '@/lib/store';
import { Badge, Button } from './ui';

/** Fecha en español con solo la primera letra en mayúscula ("Sábado, 30 de enero de 2027"). */
export function fmtDate(date: string, long = false) {
  const s = new Date(`${date}T12:00:00`).toLocaleDateString('es-CL', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function StatusBadge({ b }: { b: Booking }) {
  return <Badge tone={STATUS_TONE[b.status] === 'neutral' ? 'neutral' : STATUS_TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>;
}

/** Seguimiento de la reserva, como el seguimiento de un envío. */
export function StatusTracker({ b }: { b: Booking }) {
  if (['cancelled', 'rejected', 'expired', 'disputed'].includes(b.status)) {
    const text = {
      cancelled: `Reserva cancelada${b.refundRate !== null ? `. Reembolso del ${Math.round(b.refundRate * 100)}% de lo pagado.` : '.'}`,
      rejected: 'La profesional no pudo tomarla. Te devolvemos el 100%.',
      expired: 'El pago no se completó a tiempo.',
      disputed: 'Hay un incidente abierto. El equipo lo está revisando.',
    }[b.status as 'cancelled' | 'rejected' | 'expired' | 'disputed'];
    return <p className={`rounded-[var(--radius-box)] p-3 text-sm ${b.status === 'disputed' ? 'bg-warn-soft text-warn' : 'bg-bad-soft text-bad'}`}>{text}</p>;
  }
  const steps = [
    { label: 'Pagada', done: true },
    { label: 'Confirmada por la profesional', done: ['acknowledged', 'trial_pending', 'in_progress', 'completed'].includes(b.status) },
    ...(b.query.wantsTrial ? [{ label: 'Prueba de novia', done: b.trialDone }] : []),
    { label: 'Saldo pagado', done: b.balancePaid },
    { label: 'Realizada', done: b.status === 'completed' },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <ol className="grid gap-2 sm:flex sm:gap-0" aria-label="Seguimiento de la reserva">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center gap-2 sm:flex-1 sm:flex-col sm:items-start sm:gap-1">
          <div className="flex items-center sm:w-full">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.done ? 'bg-ok text-white' : i === current ? 'border-2 border-brand bg-white text-brand' : 'border-2 border-line bg-white text-ink-soft'}`}>
              {s.done ? '✓' : i + 1}
            </span>
            {i < steps.length - 1 && <span aria-hidden="true" className={`hidden h-0.5 flex-1 sm:block ${s.done ? 'bg-ok' : 'bg-line'}`} />}
          </div>
          <span className={`text-sm sm:pr-2 sm:text-xs ${i === current ? 'font-semibold' : s.done ? '' : 'text-ink-soft'}`}>
            {s.label}
            {s.done ? '' : i === current ? ' (siguiente)' : ''}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Los adicionales salen del cobro, que no cambia si la profesional edita su servicio después. */
function bookedExtras(b: Booking, p: Participant): string[] {
  if (!p.extras?.length) return [];
  const own = p.services.map(categoryLabel);
  const names = b.price.lines.filter((l) => l.label.startsWith(`${p.label}: `)).map((l) => l.label.slice(p.label.length + 2));
  return [...new Set(names)].filter((n) => !own.includes(n));
}

export function BookingFacts({ b, money = 'client' }: { b: Booking; money?: 'client' | 'pro' | 'admin' }) {
  return (
    <div className="space-y-3 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-ink-soft">Fecha</dt>
        <dd>{fmtDate(b.query.date, true)}</dd>
        <dt className="text-ink-soft">Horario</dt>
        <dd>Llega {fmtMinutes(b.arrivalMin)}, comienza {fmtMinutes(b.startMin)}, listas {b.query.readyBy}</dd>
        <dt className="text-ink-soft">Lugar</dt>
        <dd>
          {venueLabel(b.query.venueType)}, {b.query.commune}
          {b.access.venueName ? ` · ${b.access.venueName}` : ''}
        </dd>
        <dt className="text-ink-soft">Personas</dt>
        <dd>
          <ul>
            {b.query.participants.map((p) => (
              <li key={p.id}>
                {p.label}: {p.services.map(categoryLabel).join(', ')}
                {bookedExtras(b, p).map((x) => <span key={x} className="block font-medium text-brand-dark">+ {x}</span>)}
              </li>
            ))}
          </ul>
        </dd>
      </dl>
      <div className="flex flex-wrap gap-x-5 gap-y-1 rounded-[var(--radius-box)] bg-page p-3">
        <span>Total {clp(b.price.totalClp)}</span>
        {money === 'pro' ? (
          <>
            <span>Comisión {b.commissionRate}%: {clp(b.price.commissionClp)}</span>
            <strong>Recibes {clp(b.price.proPayoutClp)}</strong>
          </>
        ) : (
          <>
            <span>Abono {clp(b.price.depositClp)} pagado</span>
            <span>Saldo {clp(b.price.balanceClp)} {b.balancePaid ? 'pagado' : 'pendiente'}</span>
            {money === 'admin' && <span>Comisión {clp(b.price.commissionClp)} · a la profesional {clp(b.price.proPayoutClp)}</span>}
          </>
        )}
      </div>
    </div>
  );
}

export function CalendarButton({ b, title }: { b: Booking; title: string }) {
  return (
    <Button
      variant="outline"
      onClick={() => {
        const url = URL.createObjectURL(new Blob([bookingIcs(b, title)], { type: 'text/calendar' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${b.code}.ics`;
        a.click();
        URL.revokeObjectURL(url);
      }}
    >
      Agregar a mi calendario
    </Button>
  );
}

/** Conversación de la reserva entre clienta y profesional (el equipo la ve si hay incidente). */
export function Chat({ b, me }: { b: Booking; me: Message['from'] }) {
  const { state, sendMessage } = useStore();
  const [text, setText] = useState('');
  const msgs = state.messages.filter((m) => m.bookingId === b.id);
  const closed = ['cancelled', 'rejected', 'expired'].includes(b.status);
  const who = { client: b.clientName.split(' ')[0], pro: 'Profesional', team: 'Equipo Glamtopía' };
  return (
    <section aria-labelledby={`chat-${b.id}`}>
      <h2 id={`chat-${b.id}`} className="mb-2 text-lg font-semibold">
        Mensajes
      </h2>
      {msgs.length === 0 ? (
        <p className="mb-3 text-sm text-ink-soft">Todavía no hay mensajes. Úsalos para coordinar referencias, acceso o la prueba.</p>
      ) : (
        <ul className="mb-3 max-h-80 space-y-2 overflow-y-auto">
          {msgs.map((m) => (
            <li key={m.id} className={`max-w-[85%] rounded-[var(--radius-box)] px-3 py-2 text-sm ${m.from === me ? 'ml-auto bg-brand-soft' : 'bg-page'}`}>
              <p className="text-xs font-semibold text-ink-soft">
                {m.from === me ? 'Tú' : who[m.from]} · {new Date(m.at).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </p>
              <p>{m.text}</p>
            </li>
          ))}
        </ul>
      )}
      {closed ? (
        <p className="text-sm text-ink-soft">La reserva está cerrada; para algo más escribe a soporte.</p>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            sendMessage(b.id, me, text.trim());
            setText('');
          }}
        >
          <label htmlFor={`msg-${b.id}`} className="sr-only">
            Escribe un mensaje
          </label>
          <input id={`msg-${b.id}`} className="field" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe un mensaje" />
          <Button type="submit" disabled={!text.trim()}>
            Enviar
          </Button>
        </form>
      )}
    </section>
  );
}
