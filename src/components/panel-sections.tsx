'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2 } from 'lucide-react';
import { fmtDate, StatusBadge } from './booking-summary';
import { ReputationBar } from './reputation-bar';
import { Badge, Box, Button, Empty, Field, Photo, Stars, Tabs } from './ui';
import { COMMUNES, SERVICE_CATEGORIES, SPACE_NEEDS, SPECIALTY_BADGES, VENUE_TYPES, type ServiceCategoryId } from '@/lib/domain/catalog';
import { clp, listingScore, MAX_COMMISSION, MIN_COMMISSION, splitTotal } from '@/lib/domain/pricing';
import { reputation } from '@/lib/domain/reputation';
import { fmtMinutes } from '@/lib/domain/schedule';
import type { Booking, Pro } from '@/lib/domain/types';
import { useStore } from '@/lib/store';

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export function readiness(p: Pro) {
  const steps = [
    { label: 'Documentos enviados', done: p.documents.length >= 2, href: '/panel?s=perfil' },
    { label: '3 fotos de portafolio aprobadas', done: p.portfolio.filter((f) => f.approved).length >= 3, href: '/panel?s=perfil' },
    { label: 'Un servicio publicado', done: p.services.some((s) => s.published), href: '/panel?s=servicios' },
    { label: 'Horario semanal', done: Object.values(p.weeklyHours).some(Boolean), href: '/panel?s=agenda' },
    { label: 'Comunas', done: Object.keys(p.coverage).length > 0, href: '/panel?s=cobertura' },
    { label: 'Verificación del equipo', done: p.verification === 'verified', href: undefined },
    { label: 'Cuenta bancaria aprobada', done: p.bank?.status === 'approved', href: '/panel?s=finanzas' },
  ];
  return { steps, pct: Math.round((steps.filter((s) => s.done).length / steps.length) * 100) };
}

/** Próximo martes o viernes (días de pago a profesionales). */
export function nextPayday(from = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + 1);
  while (d.getDay() !== 2 && d.getDay() !== 5) d.setDate(d.getDate() + 1);
  return d;
}

function BookingRow({ b }: { b: Booking }) {
  return (
    <li>
      <Link href={`/panel/reserva/${b.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-1 py-3 hover:bg-page">
        <span>
          <span className="font-semibold">{b.clientName}</span> · <span>{fmtDate(b.query.date)}</span>, llega {fmtMinutes(b.arrivalMin)}
          <span className="block text-sm text-ink-soft">
            {b.query.participants.length} {b.query.participants.length === 1 ? 'persona' : 'personas'} · {b.query.commune} · {b.code}
          </span>
        </span>
        <span className="flex items-center gap-3">
          <span className="text-sm">{clp(b.price.proPayoutClp)}</span>
          <StatusBadge b={b} />
        </span>
      </Link>
    </li>
  );
}

export function Summary({ pro }: { pro: Pro }) {
  const { state } = useStore();
  const mine = state.bookings.filter((b) => b.proId === pro.id);
  const toAck = mine.filter((b) => b.status === 'confirmed');
  const questions = state.questions.filter((q) => q.proId === pro.id && !q.answer);
  const upcoming = mine.filter((b) => ['acknowledged', 'trial_pending'].includes(b.status)).sort((a, b) => a.query.date.localeCompare(b.query.date));
  const toPay = mine.filter((b) => b.status === 'completed').reduce((s, b) => s + b.price.proPayoutClp, 0);
  const r = readiness(pro);
  return (
    <div className="space-y-4">
      {r.pct < 100 && (
        <Box>
          <h2 className="text-lg font-semibold">Tu perfil está al {r.pct}%</h2>
          <div className="mt-2 h-2 rounded bg-page" role="progressbar" aria-valuenow={r.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Perfil completo">
            <div className="h-2 rounded bg-brand" style={{ width: `${r.pct}%` }} />
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {r.steps.filter((s) => !s.done).map((s) => (
              <li key={s.label}>{s.href ? <Link href={s.href} className="link">{s.label}</Link> : <span>{s.label} (lo hace el equipo, en revisión)</span>}</li>
            ))}
          </ul>
        </Box>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link href="/panel?s=reservas" className="box lift p-4">
          <p className={`text-3xl font-semibold ${toAck.length ? 'text-brand-dark' : ''}`}>{toAck.length}</p>
          <p className="text-sm text-ink-soft">{toAck.length === 1 ? 'reserva por confirmar' : 'reservas por confirmar'}</p>
        </Link>
        <Link href="/panel?s=preguntas" className="box lift p-4">
          <p className={`text-3xl font-semibold ${questions.length ? 'text-brand-dark' : ''}`}>{questions.length}</p>
          <p className="text-sm text-ink-soft">{questions.length === 1 ? 'pregunta sin responder' : 'preguntas sin responder'}</p>
        </Link>
        <Link href="/panel?s=finanzas" className="box lift p-4">
          <p className="text-3xl font-semibold">{clp(toPay)}</p>
          <p className="text-sm text-ink-soft">a pagarte el {nextPayday().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
        </Link>
      </div>
      {toAck.length > 0 && (
        <Box>
          <h2 className="mb-1 text-lg font-semibold">Confirma estas reservas</h2>
          <p className="mb-2 text-sm text-ink-soft">Ya están pagadas. Tienes hasta el final del día siguiente al pago; si no confirmas, recibes una falta.</p>
          <ul className="divide-y divide-line">{toAck.map((b) => <BookingRow key={b.id} b={b} />)}</ul>
        </Box>
      )}
      <Box>
        <h2 className="mb-2 text-lg font-semibold">Próximos servicios</h2>
        {upcoming.length === 0 ? <p className="text-sm text-ink-soft">No tienes servicios confirmados todavía.</p> : <ul className="divide-y divide-line">{upcoming.map((b) => <BookingRow key={b.id} b={b} />)}</ul>}
      </Box>
      <Box>
        <h2 className="mb-2 text-lg font-semibold">Tu reputación</h2>
        <ReputationBar pro={pro} />
      </Box>
    </div>
  );
}

export function Bookings({ pro }: { pro: Pro }) {
  const { state } = useStore();
  const [tab, setTab] = useState<'ack' | 'next' | 'done' | 'cancel'>('ack');
  const mine = state.bookings.filter((b) => b.proId === pro.id).sort((a, b) => a.query.date.localeCompare(b.query.date));
  const groups = {
    ack: mine.filter((b) => b.status === 'confirmed'),
    next: mine.filter((b) => ['acknowledged', 'trial_pending', 'in_progress', 'disputed'].includes(b.status)),
    done: mine.filter((b) => b.status === 'completed'),
    cancel: mine.filter((b) => ['cancelled', 'rejected', 'expired'].includes(b.status)),
  };
  const empty = { ack: 'No tienes reservas por confirmar.', next: 'No tienes servicios próximos.', done: 'Aún no tienes servicios realizados.', cancel: 'No tienes reservas canceladas.' };
  return (
    <Box>
      <h2 className="mb-2 text-xl font-semibold">Reservas</h2>
      <Tabs label="Reservas" value={tab} onChange={setTab} items={[{ id: 'ack', label: 'Por confirmar', count: groups.ack.length }, { id: 'next', label: 'Próximas' }, { id: 'done', label: 'Realizadas' }, { id: 'cancel', label: 'Canceladas' }]} />
      {groups[tab].length === 0 ? <p className="py-6 text-center text-sm text-ink-soft">{empty[tab]}</p> : <ul className="divide-y divide-line">{groups[tab].map((b) => <BookingRow key={b.id} b={b} />)}</ul>}
    </Box>
  );
}

export function Questions({ pro }: { pro: Pro }) {
  const { state, answer } = useStore();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const qs = state.questions.filter((q) => q.proId === pro.id);
  const open = qs.filter((q) => !q.answer);
  return (
    <div className="space-y-4">
      <Box>
        <h2 className="mb-1 text-xl font-semibold">Preguntas sin responder</h2>
        <p className="mb-3 text-sm text-ink-soft">Responder rápido ayuda a que reserven. No compartas teléfono ni redes: la conversación queda aquí.</p>
        {open.length === 0 ? (
          <p className="text-sm text-ink-soft">Estás al día.</p>
        ) : (
          <ul className="space-y-4">
            {open.map((q) => (
              <li key={q.id}>
                <p className="font-medium">{q.text}</p>
                <p className="mb-2 text-xs text-ink-soft">{q.createdAt}</p>
                <form
                  className="flex flex-col gap-2 sm:flex-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const t = drafts[q.id]?.trim();
                    if (t && t.length >= 3) answer(q.id, t);
                  }}
                >
                  <label htmlFor={`a-${q.id}`} className="sr-only">Tu respuesta</label>
                  <input id={`a-${q.id}`} className="field" value={drafts[q.id] ?? ''} onChange={(e) => setDrafts({ ...drafts, [q.id]: e.target.value })} placeholder="Tu respuesta" />
                  <Button type="submit" disabled={(drafts[q.id]?.trim().length ?? 0) < 3}>Responder</Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Box>
      <Box>
        <h2 className="mb-3 text-lg font-semibold">Respondidas</h2>
        <ul className="space-y-3 text-sm">
          {qs.filter((q) => q.answer).map((q) => (
            <li key={q.id}>
              <p>{q.text}</p>
              <p className="border-l-2 border-line pl-3 text-ink-soft">{q.answer}</p>
            </li>
          ))}
        </ul>
      </Box>
    </div>
  );
}

export function Services({ pro }: { pro: Pro }) {
  const { updatePro } = useStore();
  const up = (patch: Partial<Pro>) => updatePro(pro.id, patch);
  const missing = SERVICE_CATEGORIES.filter((c) => !pro.services.some((s) => s.category === c.id));
  const setSvc = (id: string, patch: Partial<Pro['services'][number]>) => up({ services: pro.services.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  return (
    <Box>
      <h2 className="mb-1 text-xl font-semibold">Mis servicios</h2>
      <p className="mb-4 text-sm text-ink-soft">Cada servicio publicado aparece en la búsqueda como una publicación. Los cambios se guardan solos.</p>
      <ul className="divide-y divide-line">
        {pro.services.map((s) => (
          <li key={s.id} className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_100px_auto] sm:items-end">
            <Field label={SERVICE_CATEGORIES.find((c) => c.id === s.category)!.label} htmlFor={`n-${s.id}`}>
              <input id={`n-${s.id}`} className="field" maxLength={40} value={s.name} onChange={(e) => setSvc(s.id, { name: e.target.value })} />
            </Field>
            <Field label="Precio por persona" htmlFor={`p-${s.id}`}>
              <input id={`p-${s.id}`} className="field" inputMode="numeric" value={s.pricePerPersonClp} onChange={(e) => setSvc(s.id, { pricePerPersonClp: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
            </Field>
            <Field label="Minutos" htmlFor={`m-${s.id}`}>
              <input id={`m-${s.id}`} className="field" inputMode="numeric" value={s.minutes} onChange={(e) => setSvc(s.id, { minutes: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
            </Field>
            <Button variant={s.published ? 'secondary' : 'outline'} aria-pressed={s.published} onClick={() => setSvc(s.id, { published: !s.published })}>
              {s.published ? 'Publicado' : 'Pausado'}
            </Button>
            <div className="sm:col-span-4">
              <Field label="Qué incluye" htmlFor={`i-${s.id}`}>
                <input id={`i-${s.id}`} className="field" maxLength={80} value={s.includes} onChange={(e) => setSvc(s.id, { includes: e.target.value })} placeholder="Pestañas, fijación, retoque…" />
              </Field>
            </div>
          </li>
        ))}
      </ul>
      {missing.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold">Agregar un servicio</p>
          <div className="flex flex-wrap gap-1.5">
            {missing.map((c) => (
              <button key={c.id} className="chip" onClick={() => up({ services: [...pro.services, { id: `s${Date.now()}`, category: c.id as ServiceCategoryId, name: c.label, pricePerPersonClp: 30000, minutes: c.baseMinutes, includes: '', published: false }] })}>
                <Plus aria-hidden="true" className="h-4 w-4" /> {c.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-soft">Un servicio nuevo parte pausado. El largo del pelo ajusta precio y tiempo de peluquería (medio +15%, largo +30%, extensiones +50%).</p>
        </div>
      )}
    </Box>
  );
}

export function Agenda({ pro }: { pro: Pro }) {
  const { state, updatePro } = useStore();
  const up = (patch: Partial<Pro>) => updatePro(pro.id, patch);
  const [day, setDay] = useState('');
  const busy = (date: string) => state.bookings.filter((b) => b.proId === pro.id && b.query.date === date && ['confirmed', 'acknowledged', 'trial_pending'].includes(b.status)).length;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Box>
        <h2 className="mb-1 text-xl font-semibold">Horario semanal</h2>
        <p className="mb-3 text-sm text-ink-soft">La llegada y el armado del puesto cuentan dentro del horario. Entre dos eventos del mismo día dejamos 60 minutos de traslado.</p>
        <ul className="space-y-2">
          {DAYS.map((d, i) => {
            const h = pro.weeklyHours[i] ?? null;
            return (
              <li key={d} className="flex min-h-11 flex-wrap items-center gap-2 text-sm">
                <span className="w-24">{d}</span>
                {h ? (
                  <>
                    <label className="sr-only" htmlFor={`f${i}`}>{d}, desde</label>
                    <input id={`f${i}`} className="field !w-20" type="number" min={0} max={23} value={h[0]} onChange={(e) => up({ weeklyHours: { ...pro.weeklyHours, [i]: [Number(e.target.value), h[1]] } })} />
                    <span aria-hidden="true">a</span>
                    <label className="sr-only" htmlFor={`t${i}`}>{d}, hasta</label>
                    <input id={`t${i}`} className="field !w-20" type="number" min={1} max={24} value={h[1]} onChange={(e) => up({ weeklyHours: { ...pro.weeklyHours, [i]: [h[0], Number(e.target.value)] } })} />
                    <button className="link min-h-11 px-2" onClick={() => up({ weeklyHours: { ...pro.weeklyHours, [i]: null } })}>No trabajo</button>
                  </>
                ) : (
                  <button className="chip" onClick={() => up({ weeklyHours: { ...pro.weeklyHours, [i]: [8, 20] } })}>Libre · abrir de 8 a 20</button>
                )}
              </li>
            );
          })}
        </ul>
      </Box>
      <Box>
        <h2 className="mb-1 text-xl font-semibold">Días sin atención</h2>
        <p className="mb-3 text-sm text-ink-soft">Vacaciones u otro trabajo. Nadie te puede reservar esos días; lo que ya está reservado se mantiene.</p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (day && !pro.blockedDates.includes(day)) up({ blockedDates: [...pro.blockedDates, day].sort() });
            setDay('');
          }}
        >
          <label htmlFor="block" className="sr-only">Día a cerrar</label>
          <input id="block" type="date" className="field" min={new Date().toISOString().slice(0, 10)} value={day} onChange={(e) => setDay(e.target.value)} />
          <Button type="submit" disabled={!day}>Cerrar día</Button>
        </form>
        {day && busy(day) > 0 && <p className="mt-2 text-sm text-warn">Ese día ya tienes {busy(day)} {busy(day) === 1 ? 'reserva' : 'reservas'}: se mantienen. Si no puedes ir, escribe a soporte.</p>}
        {pro.blockedDates.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">No tienes días cerrados.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {pro.blockedDates.map((d) => (
              <li key={d} className="flex min-h-11 items-center justify-between text-sm">
                <span>{fmtDate(d, true)}</span>
                <button aria-label={`Abrir de nuevo el ${d}`} className="flex h-11 w-11 items-center justify-center rounded hover:bg-bad-soft hover:text-bad" onClick={() => up({ blockedDates: pro.blockedDates.filter((x) => x !== d) })}>
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Box>
    </div>
  );
}

export function Coverage({ pro }: { pro: Pro }) {
  const { updatePro } = useStore();
  const up = (patch: Partial<Pro>) => updatePro(pro.id, patch);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Box className="space-y-4">
        <h2 className="text-xl font-semibold">Dónde atiendes</h2>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Tipos de lugar</legend>
          <div className="flex flex-wrap gap-1.5">
            {VENUE_TYPES.map((v) => (
              <button key={v.id} className="chip" aria-pressed={pro.venueTypes.includes(v.id)} onClick={() => up({ venueTypes: pro.venueTypes.includes(v.id) ? pro.venueTypes.filter((x) => x !== v.id) : [...pro.venueTypes, v.id] })}>
                {v.label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Personas en tu equipo" htmlFor="team" hint="Contándote; trabajan en paralelo.">
            <input id="team" className="field" type="number" min={1} max={6} value={pro.teamSize} onChange={(e) => up({ teamSize: Math.max(1, Number(e.target.value)) })} />
          </Field>
          <Field label="Máximo por evento" htmlFor="max">
            <input id="max" className="field" type="number" min={1} max={40} value={pro.maxPeople} onChange={(e) => up({ maxPeople: Math.max(1, Number(e.target.value)) })} />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Tu kit para lo que falte en el lugar</legend>
          <ul className="space-y-1">
            {SPACE_NEEDS.map((s) => {
              const v = pro.kit[s.id];
              return (
                <li key={s.id} className="flex min-h-11 items-center gap-2 text-sm">
                  <label className="flex flex-1 items-center gap-2">
                    <input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={v !== undefined} onChange={(e) => { const k = { ...pro.kit }; if (e.target.checked) k[s.id] = 0; else delete k[s.id]; up({ kit: k }); }} />
                    {s.kitItem}
                  </label>
                  {v !== undefined && (
                    <>
                      <label htmlFor={`k-${s.id}`} className="sr-only">Cobro por {s.kitItem}</label>
                      <input id={`k-${s.id}`} className="field !w-28" inputMode="numeric" value={v} onChange={(e) => up({ kit: { ...pro.kit, [s.id]: Number(e.target.value.replace(/\D/g, '')) || 0 } })} />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-1 text-xs text-ink-soft">0 = lo llevas sin costo. Si no lo marcas, no te ofrecemos a eventos donde falte.</p>
        </fieldset>
      </Box>
      <Box>
        <h2 className="mb-1 text-xl font-semibold">Comunas y traslado</h2>
        <p className="mb-3 text-sm text-ink-soft">Marca las comunas que cubres y cuánto cobras por llegar (0 = sin costo, se muestra en verde).</p>
        <ul className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          {COMMUNES.map((c) => {
            const fee = pro.coverage[c];
            return (
              <li key={c} className="flex min-h-11 items-center gap-2 text-sm">
                <label className="flex flex-1 items-center gap-2">
                  <input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={fee !== undefined} onChange={(e) => { const n = { ...pro.coverage }; if (e.target.checked) n[c] = 0; else delete n[c]; up({ coverage: n }); }} />
                  {c}
                </label>
                {fee !== undefined && (
                  <>
                    <label htmlFor={`fee-${c}`} className="sr-only">Traslado a {c}</label>
                    <input id={`fee-${c}`} className="field !w-24 !min-h-9 !py-1" inputMode="numeric" value={fee} onChange={(e) => up({ coverage: { ...pro.coverage, [c]: Number(e.target.value.replace(/\D/g, '')) || 0 } })} />
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </Box>
    </div>
  );
}

export function ReputationSection({ pro }: { pro: Pro }) {
  const { state, reportReview } = useStore();
  const rep = reputation(pro, state.bookings);
  const reviews = state.reviews.filter((r) => r.proId === pro.id);
  return (
    <div className="space-y-4">
      <Box>
        <h2 className="mb-2 text-xl font-semibold">Reputación</h2>
        <ReputationBar pro={pro} />
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><dt className="text-ink-soft">Calificación</dt><dd className="text-lg">{pro.rating?.toFixed(1).replace('.', ',') ?? 'Sin opiniones'}</dd></div>
          <div><dt className="text-ink-soft">Realizados aquí</dt><dd className="text-lg">{rep.completed}</dd></div>
          <div><dt className="text-ink-soft">Rechazos</dt><dd className="text-lg">{rep.cancelledByPro}</dd></div>
          <div><dt className="text-ink-soft">Faltas</dt><dd className="text-lg">{rep.penalties}</dd></div>
        </dl>
        {pro.penalties.length > 0 && (
          <ul className="mt-4 space-y-1 text-sm">
            {pro.penalties.map((p) => (
              <li key={p.id}>
                <Badge tone={p.kind === 'warning' ? 'warn' : 'bad'}>{p.kind === 'warning' ? 'Advertencia' : p.kind === 'surcharge' ? 'Recargo de comisión' : 'Suspensión'}</Badge> {p.date}: {p.reason}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-ink-soft">Sube con buenas opiniones y confirmando a tiempo; baja con rechazos y faltas. Tu reputación no cambia tu comisión, sí tu posición.</p>
      </Box>
      <Box>
        <h2 className="mb-3 text-lg font-semibold">Opiniones de tus clientas</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-ink-soft">Todavía no tienes opiniones. Llegan cuando una clienta cierra un servicio.</p>
        ) : (
          <ul className="divide-y divide-line">
            {reviews.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <Stars rating={r.rating} />
                  <p className="text-sm">{r.comment}</p>
                  <p className="text-xs text-ink-soft">{r.author} · {r.createdAt}{r.hidden && ' · oculta por el equipo'}</p>
                </div>
                {r.reported ? <Badge tone="warn">Reportada, en revisión</Badge> : !r.hidden && <Button variant="outline" onClick={() => reportReview(r.id)}>Reportar</Button>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-ink-soft">No puedes responder ni borrar opiniones. Reporta solo las ofensivas o de alguien que no te contrató.</p>
      </Box>
    </div>
  );
}

export function Finances({ pro }: { pro: Pro }) {
  const { state, updatePro } = useStore();
  const [bank, setBank] = useState({ bank: pro.bank?.bank ?? '', account: pro.bank?.account ?? '' });
  const mine = state.bookings.filter((b) => b.proId === pro.id);
  const done = mine.filter((b) => b.status === 'completed');
  const future = mine.filter((b) => ['confirmed', 'acknowledged', 'trial_pending', 'in_progress'].includes(b.status));
  const payday = nextPayday();
  const approved = pro.bank?.status === 'approved';
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Box>
          <p className="text-sm text-ink-soft">Próximo pago, {payday.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <p className="price text-4xl">{clp(approved ? done.reduce((s, b) => s + b.price.proPayoutClp, 0) : 0)}</p>
          {!approved && <p className="mt-1 text-sm text-warn">Retenido hasta que el equipo apruebe tu cuenta bancaria.</p>}
        </Box>
        <Box>
          <p className="text-sm text-ink-soft">Por realizar (se paga después del servicio)</p>
          <p className="price text-4xl">{clp(future.reduce((s, b) => s + b.price.proPayoutClp, 0))}</p>
        </Box>
      </div>
      <Box>
        <h2 className="mb-2 text-lg font-semibold">Servicios realizados</h2>
        {done.length === 0 ? (
          <p className="text-sm text-ink-soft">Todavía no hay servicios realizados para pagar.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-ink-soft">
              <tr><th className="pb-1 font-medium">Reserva</th><th className="pb-1 text-right font-medium">Total</th><th className="pb-1 text-right font-medium">Comisión</th><th className="pb-1 text-right font-medium">Recibes</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {done.map((b) => (
                <tr key={b.id}><td className="py-2">{b.code} · {b.query.date}</td><td className="text-right">{clp(b.price.totalClp)}</td><td className="text-right">{clp(b.price.commissionClp)}</td><td className="text-right font-semibold">{clp(b.price.proPayoutClp)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-2 text-xs text-ink-soft">Por cada pago emites una boleta de honorarios a Glamtopía.</p>
      </Box>
      <Box>
        <h2 className="mb-1 text-lg font-semibold">Cuenta bancaria</h2>
        <p className="mb-3 text-sm text-ink-soft">A nombre de {pro.name}. Cada cambio lo revisa el equipo antes del siguiente pago.</p>
        <form
          className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (bank.bank.trim().length > 2 && bank.account.trim().length > 4) updatePro(pro.id, { bank: { holder: pro.name, bank: bank.bank.trim(), account: bank.account.trim(), status: 'pending' } });
          }}
        >
          <Field label="Banco" htmlFor="bk"><input id="bk" className="field" value={bank.bank} onChange={(e) => setBank({ ...bank, bank: e.target.value })} /></Field>
          <Field label="Número de cuenta" htmlFor="ac"><input id="ac" className="field" inputMode="numeric" value={bank.account} onChange={(e) => setBank({ ...bank, account: e.target.value })} /></Field>
          <Button type="submit" variant="outline">Guardar</Button>
        </form>
        {pro.bank && <p className="mt-2 text-sm"><Badge tone={approved ? 'ok' : 'warn'}>{approved ? 'Aprobada' : 'En revisión'}</Badge></p>}
      </Box>
    </div>
  );
}

export function Rules({ pro }: { pro: Pro }) {
  const { state, updatePro } = useStore();
  const up = (patch: Partial<Pro>) => updatePro(pro.id, patch);
  const ex = splitTotal(200_000, pro.commissionRate);
  const score = listingScore(pro.rating, pro.commissionRate);
  const others = state.pros.filter((p) => p.id !== pro.id && p.verification === 'verified' && !p.suspended);
  const ahead = others.filter((p) => listingScore(p.rating, p.commissionRate) < score).length;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Box className="space-y-3">
        <h2 className="text-xl font-semibold">Tu comisión: {pro.commissionRate}%</h2>
        <label htmlFor="com" className="sr-only">Comisión</label>
        <input id="com" type="range" min={MIN_COMMISSION} max={MAX_COMMISSION} value={pro.commissionRate} onChange={(e) => up({ commissionRate: Number(e.target.value) })} className="h-11 w-full accent-[var(--color-brand)]" />
        <p className="text-sm">Con esta comisión apareces antes que {ahead} de {others.length} profesionales verificadas.</p>
        <p className="rounded-[var(--radius-box)] bg-page p-3 text-sm">En un evento de {clp(200_000)}: sin IVA {clp(ex.netClp)}, comisión {clp(ex.commissionClp)}, <strong>recibes {clp(ex.proPayoutClp)}</strong>.</p>
      </Box>
      <Box className="space-y-4">
        <h2 className="text-xl font-semibold">Reglas de reserva</h2>
        <Field label={`Anticipación mínima: ${pro.minNoticeHours >= 48 ? `${Math.round(pro.minNoticeHours / 24)} días` : `${pro.minNoticeHours} horas`}`} htmlFor="notice">
          <input id="notice" type="range" min={12} max={720} step={12} value={pro.minNoticeHours} onChange={(e) => up({ minNoticeHours: Number(e.target.value) })} className="h-11 w-full accent-[var(--color-brand)]" />
        </Field>
        <Field label={`Recargo si empiezas antes de las 7:00: ${pro.earlyStartSurchargePct}%`} htmlFor="early" hint="Se suma a los servicios; la clienta ve el precio final.">
          <input id="early" type="range" min={0} max={50} step={5} value={pro.earlyStartSurchargePct} onChange={(e) => up({ earlyStartSurchargePct: Number(e.target.value) })} className="h-11 w-full accent-[var(--color-brand)]" />
        </Field>
        <fieldset className="space-y-2 rounded-[var(--radius-box)] bg-page p-3 text-sm">
          <legend className="sr-only">Prueba de novia</legend>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={pro.trial.offered} onChange={(e) => up({ trial: { ...pro.trial, offered: e.target.checked } })} /> Ofrezco prueba de novia</label>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[var(--color-brand)]" checked={pro.trial.requiredForBridal} disabled={!pro.trial.offered} onChange={(e) => up({ trial: { ...pro.trial, requiredForBridal: e.target.checked } })} /> Es obligatoria para servicios de novia</label>
          <Field label="Precio de la prueba (0 = incluida)" htmlFor="trialp">
            <input id="trialp" className="field" inputMode="numeric" disabled={!pro.trial.offered} value={pro.trial.priceClp} onChange={(e) => up({ trial: { ...pro.trial, priceClp: Number(e.target.value.replace(/\D/g, '')) || 0 } })} />
          </Field>
        </fieldset>
      </Box>
    </div>
  );
}

export function Profile({ pro }: { pro: Pro }) {
  const { updatePro, uploadPhoto } = useStore();
  const [uploading, setUploading] = useState(false);
  const up = (patch: Partial<Pro>) => updatePro(pro.id, patch);
  const [picking, setPicking] = useState(false);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Box className="space-y-4">
        <h2 className="text-xl font-semibold">Perfil público</h2>
        <Field label="Frase" htmlFor="hl"><input id="hl" className="field" maxLength={60} value={pro.headline} onChange={(e) => up({ headline: e.target.value })} /></Field>
        <Field label="Presentación" htmlFor="bio"><textarea id="bio" className="field" rows={4} maxLength={500} value={pro.bio} onChange={(e) => up({ bio: e.target.value })} /></Field>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Especialidades</legend>
          <div className="flex flex-wrap gap-1.5">
            {SPECIALTY_BADGES.map((s) => <button key={s} className="chip" aria-pressed={pro.specialties.includes(s)} onClick={() => up({ specialties: pro.specialties.includes(s) ? pro.specialties.filter((x) => x !== s) : [...pro.specialties, s] })}>{s}</button>)}
          </div>
        </fieldset>
        <Field label="Marcas con las que trabajas (separadas por coma)" htmlFor="br"><input id="br" className="field" value={pro.brands.join(', ')} onChange={(e) => up({ brands: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></Field>
        <div>
          <h3 className="mb-1 font-semibold">Documentos</h3>
          <ul className="text-sm">
            {pro.documents.map((d) => (
              <li key={d.id} className="flex min-h-9 items-center justify-between">
                <span>{d.label}</span>
                <Badge tone={d.status === 'approved' ? 'ok' : d.status === 'rejected' ? 'bad' : 'warn'}>{d.status === 'approved' ? 'Aprobado' : d.status === 'rejected' ? 'Rechazado' : 'En revisión'}</Badge>
              </li>
            ))}
          </ul>
        </div>
      </Box>
      <Box>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Portafolio</h2>
          <Button variant="secondary" aria-expanded={picking} onClick={() => setPicking(!picking)}><Plus aria-hidden="true" className="h-4 w-4" /> Agregar foto</Button>
        </div>
        {picking && (
          <div className="mb-4 rounded-[var(--radius-box)] bg-page p-3">
            <label htmlFor="new-photo" className="mb-2 block text-sm">Sube una foto de tu trabajo (hasta 10 MB). Queda en revisión del equipo antes de publicarse.</label>
            <input
              id="new-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded file:border-0 file:bg-brand-soft file:px-4 file:font-semibold file:text-brand-dark"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f || f.size > 10 * 1024 * 1024) return;
                setUploading(true);
                await uploadPhoto(pro.id, f, 'Foto nueva');
                setUploading(false);
                setPicking(false);
              }}
            />
            {uploading && <p role="status" className="mt-2 text-sm text-ink-soft">Subiendo…</p>}
          </div>
        )}
        {pro.portfolio.length === 0 ? (
          <Empty title="Sin fotos todavía">Necesitas 3 fotos aprobadas para aparecer en la búsqueda.</Empty>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {pro.portfolio.map((f) => (
              <li key={f.id} className="relative">
                <Photo src={f.src} alt={f.caption} />
                {!f.approved && <span className="absolute left-1.5 top-1.5"><Badge tone="warn">En revisión</Badge></span>}
                <button aria-label={`Quitar foto ${f.caption}`} className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 hover:text-bad" onClick={() => up({ portfolio: pro.portfolio.filter((x) => x.id !== f.id) })}>
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Box>
    </div>
  );
}
