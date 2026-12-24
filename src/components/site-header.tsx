'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { Bell, CalendarCheck, Heart, MapPin, Menu, Search, X } from 'lucide-react';
import { CATEGORY_GROUPS } from '@/lib/domain/catalog';
import { eventLines } from '@/lib/domain/event';
import type { TestProfile } from '@/lib/data/test-accounts';
import { useStore } from '@/lib/store';
import { LogoMark } from './logo';
import { SERVICE_ICON } from './service-icons';
import { TestProfileSwitch } from './test-profiles';
import { Container } from './ui';

function AccountBar({ profiles }: { profiles: TestProfile[] }) {
  const { state, ready, signOut, clearError } = useStore();
  const router = useRouter();
  const path = usePathname();
  const roleLabel = state.role === 'admin' ? 'Equipo' : state.role === 'pro' ? 'Profesional' : 'Cliente';
  return (
    <>
      <div className="bg-ink text-white">
        <Container className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5 text-xs">
          <p>Sitio de pruebas: los pagos son simulados y las fichas marcadas "muestra" son ficticias.</p>
          {ready && (
            <div className="flex flex-wrap items-center gap-2">
              <TestProfileSwitch profiles={profiles} />
              {state.signedIn ? (
                <>
                  <span className="text-white/85">
                    {state.userName || state.email} · {roleLabel}
                  </span>
                  <button
                    className="min-h-8 rounded px-2.5 underline hover:bg-white/15"
                    onClick={async () => {
                      await signOut();
                      router.push('/');
                    }}
                  >
                    Salir
                  </button>
                </>
              ) : (
                <>
                  <Link href={`/ingresar?next=${encodeURIComponent(path)}`} className="flex min-h-8 items-center rounded px-2.5 font-semibold hover:bg-white/15">
                    Ingresar
                  </Link>
                  <Link href={`/ingresar?modo=crear&next=${encodeURIComponent(path)}`} className="flex min-h-8 items-center rounded px-2.5 underline hover:bg-white/15">
                    Crear cuenta
                  </Link>
                </>
              )}
            </div>
          )}
        </Container>
      </div>
      {state.error && (
        <div role="alert" className="bg-bad-soft text-bad">
          <Container className="flex items-start justify-between gap-3 py-2 text-sm">
            <p>{state.error}</p>
            <button className="min-h-8 shrink-0 rounded px-2 font-semibold underline" onClick={clearError}>
              Cerrar
            </button>
          </Container>
        </div>
      )}
    </>
  );
}

/** Fila de servicios, con el grupo abierto marcado. */
function ServicesBar({ active }: { active: string | null }) {
  return (
    <nav aria-label="Servicios" className="border-b border-line bg-white">
      <Container>
        <ul className="grid grid-cols-6 gap-0.5 py-1 md:flex md:justify-center md:gap-4">
          {CATEGORY_GROUPS.map((g) => {
            const Icon = SERVICE_ICON[g];
            const on = active === g;
            return (
              <li key={g} className="min-w-0">
                <Link
                  href={`/buscar?g=${encodeURIComponent(g)}`}
                  aria-current={on ? 'page' : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-[var(--radius-box)] px-0.5 text-center text-[10.5px] font-medium leading-tight tracking-tight hover:bg-brand-soft hover:text-brand-dark md:min-h-11 md:flex-row md:gap-2 md:px-3 md:text-sm md:tracking-normal ${on ? 'bg-brand-soft text-brand-dark' : 'text-ink'}`}
                >
                  <Icon className="h-6 w-6 shrink-0 text-brand md:h-5 md:w-5" />
                  {g}
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </nav>
  );
}

function ServicesNav() {
  const path = usePathname();
  const sp = useSearchParams();
  return <ServicesBar active={path === '/buscar' ? sp.get('g') : null} />;
}

function CountDot({ n, label }: { n: number; label: string }) {
  if (!n) return null;
  return (
    <span className="absolute -right-1.5 -top-1 min-w-4 rounded-full bg-accent px-1 text-center text-[11px] font-bold leading-4 text-ink" aria-label={label}>
      {n}
    </span>
  );
}

export function SiteHeader({ profiles }: { profiles: TestProfile[] }) {
  const { state } = useStore();
  const router = useRouter();
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [text, setText] = useState('');
  const menuBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(false);
        menuBtn.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  const role = state.role;
  const unread = state.notifications.filter((n) => !n.read).length;
  const eventCount = state.draft ? eventLines(state.draft).length : 0;
  const assigned = Object.keys(state.assignments).length;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    router.push(text.trim() ? `/buscar?q=${encodeURIComponent(text.trim())}` : '/buscar');
  };

  const links =
    role === 'client'
      ? [
          { href: '/cuenta', label: 'Mis reservas' },
          { href: '/favoritos', label: 'Favoritos' },
          { href: '/para-profesionales', label: 'Trabaja con nosotras' },
        ]
      : role === 'pro'
        ? [
            { href: '/panel', label: 'Mi panel' },
            { href: '/panel?s=reservas', label: 'Reservas' },
            { href: '/panel?s=preguntas', label: 'Preguntas' },
          ]
        : [
            { href: '/admin', label: 'Panel del equipo' },
            { href: '/perfiles', label: 'Perfiles' },
          ];

  return (
    <>
      <AccountBar profiles={profiles} />
      <header className="bg-brand text-white">
        <Container className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 py-2.5 md:grid-cols-[200px_minmax(0,620px)_1fr] md:gap-x-6">
          <Link href="/" aria-label="Glamtopía, inicio" className="col-start-1 row-start-1 flex min-h-11 items-center gap-1.5 text-2xl font-bold tracking-tight">
            <LogoMark className="h-9 w-9 shrink-0" />
            <span aria-hidden="true">glamtopía</span>
          </Link>

          <form onSubmit={submit} role="search" className="col-span-3 col-start-1 row-start-2 flex md:col-span-1 md:col-start-2 md:row-start-1">
            <label htmlFor="q" className="sr-only">
              Buscar servicios o profesionales
            </label>
            <input
              id="q"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Buscar maquillaje de novia, peinado, uñas…"
              className="h-11 min-w-0 flex-1 rounded-l-[var(--radius-box)] bg-white px-3 text-ink shadow-sm placeholder:text-ink-soft focus-visible:outline-2 focus-visible:outline-white"
            />
            <button aria-label="Buscar" className="flex h-11 w-12 items-center justify-center rounded-r-[var(--radius-box)] border-l border-line bg-white text-ink-soft hover:text-brand">
              <Search aria-hidden="true" className="h-5 w-5" />
            </button>
          </form>

          <div className="col-start-3 row-start-1 flex items-center justify-end gap-1 md:gap-2">
            {role === 'client' && (
              <Link href="/evento" className="relative flex min-h-11 items-center gap-1.5 rounded px-2 hover:bg-white/15" aria-label={`Mi evento, ${eventCount} servicios, ${assigned} con profesional`}>
                <CalendarCheck aria-hidden="true" className="h-6 w-6" />
                <span className="hidden text-sm lg:inline">Mi evento</span>
                <CountDot n={eventCount} label="" />
              </Link>
            )}
            {role === 'client' && (
              <Link href="/favoritos" aria-label="Favoritos" className="hidden min-h-11 min-w-11 items-center justify-center rounded hover:bg-white/15 sm:flex">
                <Heart aria-hidden="true" className="h-6 w-6" />
              </Link>
            )}
            <Link href="/notificaciones" className="relative flex min-h-11 min-w-11 items-center justify-center rounded hover:bg-white/15" aria-label={`Notificaciones${unread ? `, ${unread} sin leer` : ''}`}>
              <Bell aria-hidden="true" className="h-6 w-6" />
              <CountDot n={unread} label="" />
            </Link>
            <button ref={menuBtn} className="flex min-h-11 items-center gap-1 rounded px-2 hover:bg-white/15 md:hidden" aria-expanded={menu} aria-controls="mobile-menu" onClick={() => setMenu(true)}>
              <Menu aria-hidden="true" className="h-6 w-6" />
              <span className="text-sm">Menú</span>
            </button>
          </div>
        </Container>

        <Container className="flex min-h-10 items-center gap-4 pb-1.5 text-sm">
          {role === 'client' && (
            <Link href="/evento" className="flex min-h-9 min-w-0 items-center gap-1.5 rounded text-white/90 hover:text-white">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span className="truncate">{state.draft ? `Tu evento en ${state.draft.commune}, listas a las ${state.draft.readyBy}` : 'Arma tu evento: lugar, fecha y quiénes se preparan'}</span>
            </Link>
          )}
          <nav aria-label="Tu cuenta" className="ml-auto hidden shrink-0 items-center gap-5 md:flex">
            {links.filter((l) => l.href !== '/favoritos').map((l) => (
              <Link key={l.href} href={l.href} className="text-white/90 hover:text-white hover:underline">
                {l.label}
              </Link>
            ))}
          </nav>
        </Container>
      </header>

      {role === 'client' && (
        <Suspense fallback={<ServicesBar active={null} />}>
          <ServicesNav />
        </Suspense>
      )}

      {menu && (
        <div className="fixed inset-0 z-50 md:hidden" id="mobile-menu">
          <button aria-label="Cerrar menú" className="absolute inset-0 bg-black/40" onClick={() => setMenu(false)} />
          <nav aria-label="Menú" className="sheet absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-ink">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-lg font-semibold">Menú</p>
              <button aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center rounded hover:bg-page" onClick={() => setMenu(false)} autoFocus>
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <ul className="divide-y divide-line">
              {[...links, ...(role === 'client' ? [{ href: '/evento', label: 'Mi evento' }] : []), { href: '/perfiles', label: 'Cómo cambian los perfiles vs. Eatopía' }, ...(state.signedIn ? [] : [{ href: '/ingresar', label: 'Ingresar o crear cuenta' }])].map((l) => (
                <li key={l.href + l.label}>
                  <Link href={l.href} className="flex min-h-12 items-center">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
}
