'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { BookingFacts, StatusBadge, fmtDate } from '@/components/booking-summary';
import { shortName } from '@/components/cards';
import { Badge, Box, Button, Container, Empty, Loading, Photo, Stars } from '@/components/ui';
import { venueLabel } from '@/lib/domain/catalog';
import { clp } from '@/lib/domain/pricing';
import type { Booking } from '@/lib/domain/types';
import { SignInFirst } from '@/components/sign-in-first';
import { useStore } from '@/lib/store';

const SECTIONS = [
  { id: 'hoy', label: 'Hoy' },
  { id: 'verificacion', label: 'Verificación y fotos' },
  { id: 'servicios', label: 'Servicios' },
  { id: 'incidentes', label: 'Incidentes' },
  { id: 'opiniones', label: 'Opiniones' },
  { id: 'dinero', label: 'Dinero' },
  { id: 'recintos', label: 'Recintos' },
  { id: 'metricas', label: 'Métricas' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

const INCIDENT_LABEL = {
  allergic_reaction: 'Reacción alérgica',
  late_arrival: 'Llegó tarde',
  no_show: 'No llegó',
  result_not_as_agreed: 'Resultado distinto a lo acordado',
  damage: 'Daño',
} as const;

const paidBy = (b: Booking) => b.price.depositClp + (b.balancePaid ? b.price.balanceClp : 0);

function Admin() {
  const store = useStore();
  const { state, ready } = store;
  const sp = useSearchParams();
  const s = (SECTIONS.some((x) => x.id === sp.get('s')) ? sp.get('s') : 'hoy') as SectionId;
  if (!ready) return <Loading label="Cargando el panel del equipo…" />;
  if (!state.signedIn) return <SignInFirst next="/admin" title="Ingresa con tu cuenta del equipo" />;
  if (state.role !== 'admin') return <Container className="py-10"><Empty title="Esta sección es solo para el equipo de Glamtopía" /></Container>;

  const proName = (id: string) => state.pros.find((p) => p.id === id)?.name ?? '';
  const toVerify = state.pros.filter((p) => p.verification === 'in_review');
  const photos = state.pros.filter((p) => p.verification === 'verified').flatMap((p) => p.portfolio.filter((f) => !f.approved).map((f) => ({ pro: p, f })));
  const banks = state.pros.filter((p) => p.verification === 'verified' && p.bank?.status === 'pending');
  const unacked = state.bookings.filter((b) => b.status === 'confirmed');
  const disputes = state.bookings.filter((b) => b.status === 'disputed');
  const refunds = state.bookings.filter((b) => (b.refundRate ?? 0) > 0);
  const reported = state.reviews.filter((r) => r.reported);
  const completed = state.bookings.filter((b) => b.status === 'completed');
  const live = state.bookings.filter((b) => !['expired', 'rejected', 'cancelled'].includes(b.status));

  const counts: Partial<Record<SectionId, number>> = {
    verificacion: toVerify.length + photos.length,
    servicios: unacked.length,
    incidentes: disputes.length,
    opiniones: reported.length,
    dinero: refunds.length + banks.length,
  };

  return (
    <Container className="pb-6 pt-4">
      <p className="text-sm text-ink-soft">Panel del equipo</p>
      <h1 className="mb-4 text-2xl font-semibold">Operaciones</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Secciones del equipo" className="-mx-3 overflow-x-auto px-3 md:mx-0 md:px-0">
          <ul className="flex gap-1 md:box md:flex-col md:p-2">
            {SECTIONS.map((x) => (
              <li key={x.id} className="shrink-0">
                <Link href={`/admin?s=${x.id}`} aria-current={s === x.id ? 'page' : undefined} className={`flex min-h-11 items-center justify-between gap-2 rounded px-3 text-sm ${s === x.id ? 'bg-brand-soft font-semibold text-brand-dark' : 'bg-white hover:bg-page md:bg-transparent'}`}>
                  {x.label}
                  {!!counts[x.id] && <Badge tone="brand">{counts[x.id]}</Badge>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-4">
          {s === 'hoy' && (
            <>
              <Box>
                <h2 className="mb-3 text-lg font-semibold">Por resolver</h2>
                {disputes.length + unacked.length + toVerify.length + photos.length + refunds.length + reported.length + banks.length === 0 ? (
                  <p className="text-sm text-ink-soft">No hay nada esperando. Lo nuevo aparece aquí, lo urgente primero.</p>
                ) : (
                  <ul className="divide-y divide-line text-sm">
                    {[
                      { n: disputes.length, t: 'incidentes abiertos', href: 'incidentes', urgent: true },
                      { n: unacked.length, t: 'reservas pagadas sin confirmar por la profesional', href: 'servicios', urgent: true },
                      { n: refunds.length, t: 'reembolsos por hacer', href: 'dinero' },
                      { n: toVerify.length, t: 'postulaciones por revisar', href: 'verificacion' },
                      { n: photos.length, t: 'fotos de portafolio por revisar', href: 'verificacion' },
                      { n: banks.length, t: 'cuentas bancarias por aprobar', href: 'dinero' },
                      { n: reported.length, t: 'opiniones reportadas', href: 'opiniones' },
                    ]
                      .filter((x) => x.n)
                      .map((x) => (
                        <li key={x.t}>
                          <Link href={`/admin?s=${x.href}`} className="flex min-h-12 items-center gap-3 hover:bg-page">
                            <span className={`w-8 text-right text-xl font-semibold ${x.urgent ? 'text-bad' : 'text-brand-dark'}`}>{x.n}</span>
                            <span>{x.t}</span>
                          </Link>
                        </li>
                      ))}
                  </ul>
                )}
              </Box>
              <Box>
                <h2 className="mb-2 text-lg font-semibold">Actividad del equipo</h2>
                {state.adminLog.length === 0 ? <p className="text-sm text-ink-soft">Sin actividad todavía.</p> : (
                  <ul className="space-y-1 text-sm">{state.adminLog.slice(0, 10).map((l, i) => <li key={i}><span className="text-ink-soft">{new Date(l.at).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> · {l.text}</li>)}</ul>
                )}
              </Box>
            </>
          )}

          {s === 'verificacion' && (
            <>
              {toVerify.length === 0 && photos.length === 0 && <Empty title="Nada por revisar">Las postulaciones y fotos nuevas aparecen aquí.</Empty>}
              {toVerify.map((p) => (
                <Box key={p.id} className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-semibold">{p.name}</h2>
                      <p className="text-sm text-ink-soft">{p.headline} · {p.yearsExperience} años · vive en {p.homeCommune} · {p.services.length} servicios</p>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={() => store.verifyPro(p.id, true)}>Aprobar</Button>
                      <Button variant="danger" onClick={() => store.verifyPro(p.id, false)}>Pedir cambios</Button>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="text-sm">
                      <p className="mb-1 font-semibold">Documentos</p>
                      <ul>
                        {p.documents.map((d) => (
                          <li key={d.id}>
                            <button
                              className="link min-h-9 text-left"
                              onClick={async () => {
                                const url = await store.documentUrl(d.id);
                                if (url) window.open(url, '_blank', 'noopener');
                              }}
                            >
                              {d.label}
                            </button>
                          </li>
                        ))}
                        {p.documents.length === 0 && <li className="text-ink-soft">Sin documentos</li>}
                      </ul>
                      <p className="mt-3 font-semibold">Antes de aprobar</p>
                      <p className="text-ink-soft">Identidad y antecedentes · estudios o experiencia · fotos propias (búsqueda inversa de imagen) · protocolo de higiene · cuenta bancaria a su nombre.</p>
                    </div>
                    <ul className="grid grid-cols-3 gap-2">{p.portfolio.map((f) => <li key={f.id}><Photo src={f.src} alt={f.caption} ratio="1 / 1" /></li>)}</ul>
                  </div>
                </Box>
              ))}
              {photos.length > 0 && (
                <Box>
                  <h2 className="mb-3 text-lg font-semibold">Fotos nuevas de profesionales verificadas</h2>
                  <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {photos.map(({ pro, f }) => (
                      <li key={pro.id + f.id} className="space-y-2">
                        <Photo src={f.src} alt={f.caption} ratio="1 / 1" />
                        <p className="text-xs text-ink-soft">{pro.name}</p>
                        <div className="flex gap-1">
                          <Button className="flex-1 !px-2" onClick={() => store.approvePhoto(pro.id, f.id, true)}>Aprobar</Button>
                          <Button variant="danger" className="flex-1 !px-2" onClick={() => store.approvePhoto(pro.id, f.id, false)}>Quitar</Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Box>
              )}
              <Box>
                <h2 className="mb-2 text-lg font-semibold">Todas las profesionales</h2>
                <ul className="divide-y divide-line text-sm">
                  {state.pros.map((p) => (
                    <li key={p.id} className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-1">
                      <span>{p.name} <span className="text-ink-soft">· comisión {p.commissionRate}% · {p.penalties.length} faltas</span></span>
                      <span className="flex items-center gap-2">
                        <Badge tone={p.suspended ? 'bad' : p.verification === 'verified' ? 'ok' : 'warn'}>{p.suspended ? 'Suspendida' : p.verification === 'verified' ? 'Verificada' : p.verification === 'rejected' ? 'Con cambios pedidos' : 'En revisión'}</Badge>
                        {p.verification === 'verified' && <Button variant="outline" onClick={() => store.setSuspended(p.id, !p.suspended)}>{p.suspended ? 'Reactivar' : 'Suspender'}</Button>}
                      </span>
                    </li>
                  ))}
                </ul>
              </Box>
            </>
          )}

          {s === 'servicios' && (
            <>
              {state.bookings.length === 0 && <Empty title="No hay reservas todavía" />}
              {[...state.bookings].sort((a, b) => Number(b.status === 'confirmed') - Number(a.status === 'confirmed')).map((b) => (
                <Box key={b.id}>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">{b.code}: {b.clientName} con {shortName(proName(b.proId))}</h2>
                    <StatusBadge b={b} />
                  </div>
                  <BookingFacts b={b} money="admin" />
                  {b.status === 'confirmed' && <p className="mt-3 text-sm text-warn">Sin confirmar por la profesional. Plazo: {fmtDate(b.ackDeadline).toLowerCase()}. Si vence, llamarla y registrar la falta.</p>}
                </Box>
              ))}
            </>
          )}

          {s === 'incidentes' && (
            <>
              {disputes.length === 0 && <Empty title="Sin incidentes abiertos">Cuando una clienta reporta un problema, aparece aquí con su protocolo.</Empty>}
              {disputes.map((b) => (
                <Box key={b.id} className="space-y-3">
                  <h2 className="font-semibold">{b.code}: {b.clientName} con {shortName(proName(b.proId))}</h2>
                  {b.incident && (
                    <div className="rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm">
                      <p className="font-semibold text-bad">{INCIDENT_LABEL[b.incident.kind]}</p>
                      <p className="mt-1">{b.incident.description}</p>
                      {b.incident.kind === 'allergic_reaction' && <p className="mt-2 text-ink">Protocolo: pedir fotos; revisar si informó la alergia al pagar ({/alergia/i.test(b.beautyNotes) ? 'sí la informó' : 'no la informó'}) y si hubo prueba de parche; sugerir atención médica si corresponde.</p>}
                      {b.incident.kind === 'result_not_as_agreed' && <p className="mt-2 text-ink">Protocolo: revisar las referencias del chat y si hubo prueba previa ({b.trialDone ? 'hubo' : 'no hubo'}).</p>}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => store.resolveIncident(b.id, 'Sin responsabilidad de la profesional', 0)}>Cerrar sin reembolso</Button>
                    <Button variant="outline" onClick={() => store.resolveIncident(b.id, 'Reembolso del 50%', 0.5)}>Reembolsar 50%</Button>
                    <Button variant="danger" onClick={() => store.resolveIncident(b.id, 'Reembolso total', 1)}>Reembolsar 100%</Button>
                  </div>
                </Box>
              ))}
            </>
          )}

          {s === 'opiniones' && (
            <Box>
              <h2 className="mb-3 text-lg font-semibold">Opiniones</h2>
              <ul className="divide-y divide-line">
                {[...state.reviews].sort((a, b) => Number(!!b.reported) - Number(!!a.reported)).map((r) => (
                  <li key={r.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                    <div>
                      <Stars rating={r.rating} />
                      <p className="text-sm">{r.comment}</p>
                      <p className="text-xs text-ink-soft">{r.author} → {proName(r.proId)}{r.withPhoto && ' · con foto: revisar permiso de quienes aparecen'}</p>
                      {r.reported && <Badge tone="warn">Reportada por la profesional</Badge>}
                    </div>
                    <Button variant={r.hidden ? 'secondary' : 'outline'} onClick={() => store.hideReview(r.id)}>{r.hidden ? 'Volver a mostrar' : r.reported ? 'Ocultar' : 'Ocultar'}</Button>
                  </li>
                ))}
              </ul>
            </Box>
          )}

          {s === 'dinero' && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Box>
                <h2 className="mb-3 text-lg font-semibold">Por reembolsar</h2>
                {refunds.length === 0 ? <p className="text-sm text-ink-soft">Nada pendiente.</p> : (
                  <ul className="divide-y divide-line text-sm">
                    {refunds.map((b) => <li key={b.id} className="flex min-h-11 items-center justify-between"><span>{b.code} · {b.clientName}</span><strong>{clp(Math.round(paidBy(b) * (b.refundRate ?? 0)))}</strong></li>)}
                  </ul>
                )}
              </Box>
              <Box>
                <h2 className="mb-3 text-lg font-semibold">Pago a profesionales</h2>
                {completed.length === 0 ? <p className="text-sm text-ink-soft">Sin servicios realizados por pagar.</p> : (
                  <ul className="divide-y divide-line text-sm">
                    {completed.map((b) => <li key={b.id} className="flex min-h-11 items-center justify-between"><span>{b.code} · {proName(b.proId)}</span><strong>{clp(b.price.proPayoutClp)}</strong></li>)}
                  </ul>
                )}
                <p className="mt-2 text-xs text-ink-soft">Martes y viernes, solo servicios realizados, con boleta aprobada y cuenta a nombre de la profesional.</p>
              </Box>
              <Box className="lg:col-span-2">
                <h2 className="mb-3 text-lg font-semibold">Cuentas bancarias por aprobar</h2>
                {banks.length === 0 ? <p className="text-sm text-ink-soft">Ninguna.</p> : (
                  <ul className="divide-y divide-line text-sm">
                    {banks.map((p) => (
                      <li key={p.id} className="flex min-h-12 flex-wrap items-center justify-between gap-2">
                        <span>{p.name}: {p.bank!.bank}, cuenta {p.bank!.account} · titular {p.bank!.holder}</span>
                        <Button variant="outline" onClick={() => store.updatePro(p.id, { bank: { ...p.bank!, status: 'approved' } })}>Aprobar</Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Box>
            </div>
          )}

          {s === 'recintos' && (
            <>
              <p className="text-sm text-ink-soft">Hoteles y centros de eventos con reglas de acceso conocidas. Un recinto aliado completa solo el checkout de sus eventos.</p>
              {state.venues.map((v) => (
                <Box key={v.id} className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{v.name}</h2>
                    <p className="text-sm text-ink-soft">{venueLabel(v.type)} · {v.commune} · acceso desde {v.earliestAccess}</p>
                    <p className="mt-1 text-sm">{v.accessRules}</p>
                  </div>
                  <Button variant={v.partner ? 'secondary' : 'outline'} aria-pressed={v.partner} onClick={() => store.togglePartner(v.id)}>{v.partner ? 'Aliado' : 'Marcar como aliado'}</Button>
                </Box>
              ))}
            </>
          )}

          {s === 'metricas' && (
            <>
              <p className="text-sm text-ink-soft">Calculadas con las reservas de esta demo.</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Box><p className="text-sm text-ink-soft">Ventas vigentes</p><p className="price text-3xl">{clp(live.reduce((a, b) => a + b.price.totalClp, 0))}</p></Box>
                <Box><p className="text-sm text-ink-soft">Comisión neta</p><p className="price text-3xl">{clp(live.reduce((a, b) => a + b.price.commissionClp, 0))}</p></Box>
                <Box><p className="text-sm text-ink-soft">Personas por reserva</p><p className="price text-3xl">{(state.bookings.reduce((a, b) => a + b.query.participants.length, 0) / Math.max(1, state.bookings.length)).toFixed(1).replace('.', ',')}</p></Box>
              </div>
              <Box>
                <h2 className="mb-2 font-semibold">¿Dónde se preparan las clientas?</h2>
                <ul className="space-y-1">
                  {(['home', 'hotel', 'event_center', 'office'] as const).map((t) => {
                    const n = state.bookings.filter((b) => b.query.venueType === t).length;
                    return (
                      <li key={t} className="flex items-center gap-3 text-sm">
                        <span className="w-36">{venueLabel(t)}</span>
                        <span className="h-3 flex-1 rounded bg-page"><span className="block h-3 rounded bg-brand" style={{ width: `${(n / Math.max(1, state.bookings.length)) * 100}%` }} /></span>
                        <span className="w-6 text-right">{n}</span>
                      </li>
                    );
                  })}
                </ul>
              </Box>
            </>
          )}
        </div>
      </div>
    </Container>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading label="Cargando el panel del equipo…" />}>
      <Admin />
    </Suspense>
  );
}
