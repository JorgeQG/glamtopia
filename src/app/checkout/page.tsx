'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { shortName } from '@/components/cards';
import { fmtDate } from '@/components/booking-summary';
import { Box, Button, Container, Crumbs, Empty, Field, LinkButton, Loading } from '@/components/ui';
import { venueLabel } from '@/lib/domain/catalog';
import { eventTotal, planEvent, unassigned } from '@/lib/domain/event';
import { clp } from '@/lib/domain/pricing';
import { fmtMinutes } from '@/lib/domain/schedule';
import type { VenueAccess } from '@/lib/domain/types';
import { useStore } from '@/lib/store';

const STEPS = ['Ingresa', 'Acceso al lugar', 'Para las profesionales', 'Pago'] as const;

export default function Checkout() {
  const { state, ready, checkout } = useStore();
  const router = useRouter();
  const q = state.draft;
  const parts = useMemo(() => (q ? planEvent(state.pros, q, state.assignments, state.calendar) : []), [q, state.pros, state.assignments, state.calendar]);
  const venue = state.venues.find((v) => v.type === q?.venueType && v.commune === q?.commune);
  const [step, setStep] = useState(state.signedIn ? 1 : 0);
  const [access, setAccess] = useState<VenueAccess>({ venueName: venue?.name ?? '', address: '', roomOrArea: '', onSiteContact: '', accessNotes: venue?.accessRules ?? '' });
  const [allergies, setAllergies] = useState<boolean | null>(null);
  const [notes, setNotes] = useState('');
  const [payFull, setPayFull] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);

  if (ready && state.signedIn && step === 0) setStep(1);
  if (!ready) return <Loading label="Preparando el pago…" />;
  // Al reservar, el evento se vacía antes de que cargue "Mis reservas".
  if (paying && !q) return <Loading label="Reserva lista. Abriendo tus reservas…" />;
  const total = eventTotal(parts);
  if (!q || !total.ok || unassigned(q, state.assignments).length > 0) {
    return (
      <Container className="py-10">
        <Empty title="Tu evento todavía no está listo para pagar" action={<LinkButton href="/evento">Volver a mi evento</LinkButton>}>
          Falta elegir profesional para algún servicio o alguna ya no está disponible a esa hora.
        </Empty>
      </Container>
    );
  }

  const samplePros = state.pros.filter((p) => p.isSample && Object.values(state.assignments).includes(p.id));
  if (samplePros.length > 0) {
    return (
      <Container className="py-10">
        <Empty title="Tu evento incluye perfiles de muestra" action={<LinkButton href="/evento">Cambiar profesionales</LinkButton>}>
          {samplePros.map((p) => shortName(p.name)).join(', ')} {samplePros.length === 1 ? 'es un perfil ficticio' : 'son perfiles ficticios'} de este sitio de pruebas y no {samplePros.length === 1 ? 'recibe' : 'reciben'} reservas. Elige a otra profesional para {samplePros.length === 1 ? 'esos servicios' : 'sus servicios'} y vuelve aquí para pagar.
        </Empty>
      </Container>
    );
  }

  const isVenue = q.venueType !== 'home';
  const set = (k: keyof VenueAccess) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setAccess((a) => ({ ...a, [k]: e.target.value }));
  const nowPay = payFull ? total.totalClp : total.depositClp;

  const validateAccess = () => {
    const e: Record<string, string> = {};
    if (isVenue && access.venueName.trim().length < 2) e.venueName = 'Escribe el nombre del hotel o centro de eventos.';
    if (access.address.trim().length < 5) e.address = 'Escribe la calle y el número.';
    if (access.onSiteContact.trim().length < 2) e.onSiteContact = 'Dinos quién la recibe (nombre o cargo).';
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const validateNotes = () => {
    const e: Record<string, string> = {};
    if (allergies === null) e.allergies = 'Responde si alguien tiene alergias.';
    if (allergies && notes.trim().length < 5) e.notes = 'Cuéntanos a qué son las alergias.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const err = (k: string) => errors[k] && <p id={`e-${k}`} className="mt-1 text-sm text-bad">{errors[k]}</p>;

  return (
    <Container className="pb-6">
      <Crumbs items={[{ label: 'Mi evento', href: '/evento' }, { label: 'Pago' }]} />
      <ol className="mb-4 flex gap-1 overflow-x-auto text-sm" aria-label="Pasos del pago">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined} className={`flex shrink-0 items-center gap-1.5 rounded px-2 py-1 ${i === step ? 'bg-white font-semibold' : i < step ? 'text-ok' : 'text-ink-soft'}`}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full border text-xs">{i < step ? '✓' : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Box>
          {step === 0 && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold">Ingresa para reservar</h1>
              <p className="text-sm text-ink-soft">Tu evento queda guardado. Usamos tu cuenta para avisarte cuando la profesional confirme y para que puedas escribirle.</p>
              <div className="flex flex-wrap gap-2">
                <LinkButton href="/ingresar?next=/checkout">Ingresar</LinkButton>
                <LinkButton href="/ingresar?modo=crear&next=/checkout" variant="outline">Crear cuenta</LinkButton>
              </div>
            </div>
          )}

          {step === 1 && (
            <form
              noValidate
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (validateAccess()) setStep(2);
              }}
            >
              <h1 className="text-2xl font-semibold">{isVenue ? `¿Cómo se entra al ${venueLabel(q.venueType).toLowerCase()}?` : '¿Dónde es?'}</h1>
              {venue?.partner && <p className="rounded-[var(--radius-box)] bg-ok-soft p-3 text-sm text-ok">{venue.name} es un recinto aliado: ya conocemos sus reglas de acceso y las copiamos abajo.</p>}
              {isVenue && (
                <Field label="Nombre del recinto" htmlFor="venueName">
                  <input id="venueName" className="field" value={access.venueName} onChange={set('venueName')} aria-invalid={!!errors.venueName} aria-describedby={errors.venueName ? 'e-venueName' : undefined} />
                  {err('venueName')}
                </Field>
              )}
              <Field label="Calle y número" htmlFor="address">
                <input id="address" className="field" autoComplete="street-address" value={access.address} onChange={set('address')} placeholder={`Calle y número, ${q.commune}`} aria-invalid={!!errors.address} aria-describedby={errors.address ? 'e-address' : undefined} />
                {err('address')}
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={isVenue ? 'Habitación o sala de novias' : 'Depto. o casa (opcional)'} htmlFor="room">
                  <input id="room" className="field" value={access.roomOrArea} onChange={set('roomOrArea')} />
                </Field>
                <Field label="Quién la recibe" htmlFor="contact">
                  <input id="contact" className="field" value={access.onSiteContact} onChange={set('onSiteContact')} placeholder={isVenue ? 'Recepción, wedding planner…' : 'Tu nombre'} aria-invalid={!!errors.onSiteContact} aria-describedby={errors.onSiteContact ? 'e-onSiteContact' : undefined} />
                  {err('onSiteContact')}
                </Field>
              </div>
              <Field label="Indicaciones de acceso (opcional)" htmlFor="notes-access" hint="Estacionamiento, ascensor de servicio, registro en recepción. Solo lo ven tus profesionales.">
                <textarea id="notes-access" className="field" rows={3} value={access.accessNotes} onChange={set('accessNotes')} />
              </Field>
              <div className="flex justify-between gap-2">
                <Button type="button" variant="outline" onClick={() => router.push('/evento')}>
                  Volver a mi evento
                </Button>
                <Button type="submit">Continuar</Button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form
              noValidate
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (validateNotes()) setStep(3);
              }}
            >
              <h1 className="text-2xl font-semibold">Para tus profesionales</h1>
              <fieldset>
                <legend className="mb-2 text-sm font-medium">¿Alguien tiene alergias a cosméticos, piel sensible o lentes de contacto?</legend>
                <div className="flex gap-2">
                  {[true, false].map((v) => (
                    <label key={String(v)} className="chip">
                      <input type="radio" name="allergies" className="accent-[var(--color-brand)]" checked={allergies === v} onChange={() => setAllergies(v)} />
                      {v ? 'Sí' : 'No'}
                    </label>
                  ))}
                </div>
                {err('allergies')}
              </fieldset>
              <Field label={allergies ? 'Cuéntanos quién y a qué' : 'Referencias y preferencias (opcional)'} htmlFor="beauty" hint={allergies ? 'Te pedirán una prueba de parche antes del evento.' : 'Por ejemplo: look natural, labios rosa viejo, pelo recogido bajo.'}>
                <textarea id="beauty" className="field" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} aria-invalid={!!errors.notes} aria-describedby={errors.notes ? 'e-notes' : undefined} />
                {err('notes')}
              </Field>
              <p className="text-xs text-ink-soft">Las fotos de referencia las mandas después por el chat de cada reserva.</p>
              <div className="flex justify-between gap-2">
                <Button type="button" variant="outline" onClick={() => setStep(1)}>
                  Atrás
                </Button>
                <Button type="submit">Continuar</Button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold">¿Cómo quieres pagar?</h1>
              <fieldset className="space-y-2">
                <legend className="sr-only">Monto a pagar ahora</legend>
                {[
                  { full: false, title: `Reservar con el 50%: ${clp(total.depositClp)}`, text: `El resto (${clp(total.totalClp - total.depositClp)}) lo pagas el día del evento, antes de comenzar.` },
                  { full: true, title: `Pagar todo ahora: ${clp(total.totalClp)}`, text: 'El día del evento no tienes que pagar nada.' },
                ].map((o) => (
                  <label key={String(o.full)} className={`flex min-h-11 gap-3 rounded-[var(--radius-box)] border p-3 ${payFull === o.full ? 'border-brand bg-brand-soft' : 'border-line'}`}>
                    <input type="radio" name="pay" className="mt-1 h-4 w-4 accent-[var(--color-brand)]" checked={payFull === o.full} onChange={() => setPayFull(o.full)} />
                    <span>
                      <span className="block font-semibold">{o.title}</span>
                      <span className="text-sm text-ink-soft">{o.text}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <p className="rounded-[var(--radius-box)] bg-page p-3 text-sm">Pagas con Mercado Pago (tarjeta, débito o transferencia). En esta demo el pago es simulado y no se cobra nada.</p>
              <label className="flex gap-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-brand)]" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                <span>
                  Acepto los <Link href="/terminos" className="link underline" target="_blank">Términos y la política de cancelación</Link>: devolución del 100% hasta 7 días antes; después se pierde el abono. No aplica el derecho de retracto.
                </span>
              </label>
              <div className="flex justify-between gap-2">
                <Button type="button" variant="outline" onClick={() => setStep(2)}>
                  Atrás
                </Button>
                <Button
                  disabled={!accepted || paying}
                  onClick={async () => {
                    setPaying(true);
                    const eventId = await checkout(parts, access, [allergies ? `ALERGIAS: ${notes}` : notes].join(''), payFull);
                    if (eventId) router.push('/cuenta?pagado=1');
                    else setPaying(false);
                  }}
                >
                  <Lock aria-hidden="true" className="h-4 w-4" /> {paying ? 'Procesando…' : `Pagar ${clp(nowPay)}`}
                </Button>
              </div>
            </div>
          )}
        </Box>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <Box className="border border-line">
            <h2 className="text-lg font-semibold">Tu evento</h2>
            <p className="mb-3 text-sm text-ink-soft">
              {fmtDate(q.date, true)} · listas {q.readyBy}
            </p>
            <ul className="space-y-2 text-sm">
              {parts.map((p) =>
                p.result.ok ? (
                  <li key={p.pro.id} className="flex justify-between gap-2">
                    <span>
                      {shortName(p.pro.name)}
                      <span className="block text-xs text-ink-soft">
                        {p.keys.length} {p.keys.length === 1 ? 'servicio' : 'servicios'} · llega {fmtMinutes(p.result.match.plan.arrivalMin)}
                      </span>
                    </span>
                    <span>{clp(p.result.match.price.totalClp)}</span>
                  </li>
                ) : null,
              )}
            </ul>
            <div className="mt-3 space-y-1 border-t border-line pt-3">
              <p className="flex justify-between">
                <span>Total (IVA incluido)</span>
                <strong>{clp(total.totalClp)}</strong>
              </p>
              <p className="flex justify-between text-brand-dark">
                <span>Pagas hoy</span>
                <strong>{clp(nowPay)}</strong>
              </p>
            </div>
          </Box>
        </aside>
      </div>
    </Container>
  );
}
