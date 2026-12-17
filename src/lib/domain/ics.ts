/** Evento de calendario (.ics) para que la clienta o la profesional agreguen la reserva a su teléfono. */
import { fmtMinutes } from './schedule';
import type { Booking } from './types';

function stamp(date: string, minutes: number): string {
  const [y, m, d] = date.split('-');
  return `${y}${m}${d}T${fmtMinutes(minutes).replace(':', '')}00`;
}

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
}

export function bookingIcs(b: Booking, title: string): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Glamtopia//Reservas//ES',
    'BEGIN:VEVENT',
    `UID:${b.id}@glamtopia`,
    `DTSTART;TZID=America/Santiago:${stamp(b.query.date, b.arrivalMin)}`,
    `DTEND;TZID=America/Santiago:${stamp(b.query.date, b.endMin)}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc([b.access.venueName, b.access.address, b.query.commune].filter(Boolean).join(', '))}`,
    `DESCRIPTION:${esc(`Reserva ${b.code}. Listas a las ${b.query.readyBy}.`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
