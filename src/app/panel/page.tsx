'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { shortName } from '@/components/cards';
import { Agenda, Bookings, Coverage, Finances, Profile, Questions, ReputationSection, Rules, Summary } from '@/components/panel-sections';
import { Services } from '@/components/service-list';
import { Badge, Container, Empty, LinkButton, Loading } from '@/components/ui';
import { SignInFirst } from '@/components/sign-in-first';
import { useCurrentPro, useStore } from '@/lib/store';

const SECTIONS = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'reservas', label: 'Reservas' },
  { id: 'preguntas', label: 'Preguntas' },
  { id: 'servicios', label: 'Mis servicios' },
  { id: 'agenda', label: 'Horario y días' },
  { id: 'cobertura', label: 'Comunas y kit' },
  { id: 'reputacion', label: 'Reputación' },
  { id: 'finanzas', label: 'Pagos' },
  { id: 'reglas', label: 'Comisión y reglas' },
  { id: 'perfil', label: 'Perfil y portafolio' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

function Panel() {
  const { state, ready, setCurrentPro } = useStore();
  const pro = useCurrentPro();
  const sp = useSearchParams();
  const s = (SECTIONS.some((x) => x.id === sp.get('s')) ? sp.get('s') : 'resumen') as SectionId;
  if (!ready) return <Loading label="Cargando tu panel…" />;
  if (!state.signedIn) return <SignInFirst next="/panel" title="Ingresa a tu panel de profesional" />;
  if (!pro)
    return (
      <Container className="py-10">
        <Empty title="No tienes cuenta de profesional" action={<LinkButton href="/registro-profesional">Postular como profesional</LinkButton>} />
      </Container>
    );

  const counts: Partial<Record<SectionId, number>> = {
    reservas: state.bookings.filter((b) => b.proId === pro.id && b.status === 'confirmed').length,
    preguntas: state.questions.filter((q) => q.proId === pro.id && !q.answer).length,
  };
  const others = state.pros.filter((p) => p.id !== pro.id);

  return (
    <Container className="pb-6 pt-4">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink-soft">Panel de profesional</p>
          <h1 className="text-2xl font-semibold">Hola, {pro.name.split(' ')[0]}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {pro.verification === 'verified' && (
            <Link href={`/profesional/${pro.slug}`} className="link">
              Ver mi página pública
            </Link>
          )}
          {state.role === 'admin' && (
            <>
              <label htmlFor="as-pro" className="text-ink-soft">Equipo: ver como</label>
              <select id="as-pro" className="field !w-auto !min-h-10 !py-1 text-sm" value={pro.id} onChange={(e) => setCurrentPro(e.target.value)}>
                {[pro, ...others].map((p) => <option key={p.id} value={p.id}>{shortName(p.name)}</option>)}
              </select>
            </>
          )}
        </div>
      </div>

      {sp.get('postulacion') && (
        <p role="status" className="mb-4 rounded-[var(--radius-box)] bg-ok-soft p-4 text-ok">
          <strong>Recibimos tu postulación.</strong> El equipo revisa tus documentos y fotos; te avisamos en Notificaciones. Mientras, puedes completar tu perfil.
        </p>
      )}
      {pro.verification === 'in_review' && <p className="mb-4 rounded-[var(--radius-box)] bg-warn-soft p-3 text-sm text-warn">Tu cuenta está en revisión: tus servicios todavía no aparecen en la búsqueda.</p>}
      {pro.verification === 'rejected' && <p className="mb-4 rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">Tu postulación necesita cambios. Revisa tus documentos en Perfil y portafolio.</p>}
      {pro.suspended && <p className="mb-4 rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">Tu cuenta está suspendida: no recibes reservas nuevas. Lo ya reservado se mantiene.</p>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Secciones del panel" className="-mx-3 overflow-x-auto px-3 md:mx-0 md:px-0">
          <ul className="flex gap-1 md:box md:flex-col md:p-2">
            {SECTIONS.map((x) => (
              <li key={x.id} className="shrink-0">
                <Link
                  href={`/panel?s=${x.id}`}
                  aria-current={s === x.id ? 'page' : undefined}
                  className={`flex min-h-11 items-center justify-between gap-2 rounded px-3 text-sm ${s === x.id ? 'bg-brand-soft font-semibold text-brand-dark' : 'bg-white hover:bg-page md:bg-transparent'}`}
                >
                  {x.label}
                  {!!counts[x.id] && <Badge tone="brand">{counts[x.id]}</Badge>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          {s === 'resumen' && <Summary pro={pro} />}
          {s === 'reservas' && <Bookings pro={pro} />}
          {s === 'preguntas' && <Questions pro={pro} />}
          {s === 'servicios' && <Services pro={pro} />}
          {s === 'agenda' && <Agenda pro={pro} />}
          {s === 'cobertura' && <Coverage pro={pro} />}
          {s === 'reputacion' && <ReputationSection pro={pro} />}
          {s === 'finanzas' && <Finances pro={pro} />}
          {s === 'reglas' && <Rules pro={pro} />}
          {s === 'perfil' && <Profile pro={pro} />}
        </div>
      </div>
    </Container>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading label="Cargando tu panel…" />}>
      <Panel />
    </Suspense>
  );
}
