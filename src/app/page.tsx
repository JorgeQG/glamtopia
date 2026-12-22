'use client';

import Link from 'next/link';
import { ListingCard } from '@/components/cards';
import { SERVICE_ICON } from '@/components/service-icons';
import { Timeline } from '@/components/timeline';
import { Container, LinkButton, Loading, Photo } from '@/components/ui';
import { CATEGORY_GROUPS } from '@/lib/domain/catalog';
import { filterListings, type Listing } from '@/lib/domain/listings';
import type { ScheduleLane } from '@/lib/domain/types';
import { GROUP_PHOTO } from '@/lib/data/photos';
import { EVENT_TEMPLATES } from '@/lib/data/templates';
import { useStore } from '@/lib/store';

/** Foto de muestra para cada plantilla de evento. */
const TEMPLATE_PHOTO: Record<string, string> = {
  matrimonio: '/muestras/sala-novias.jpg',
  civil: '/muestras/novia-peinado.jpg',
  graduacion: '/muestras/ondas.jpg',
  fotos: '/muestras/editorial.jpg',
  despedida: '/muestras/masaje.jpg',
  novio: '/muestras/barberia.jpg',
  hotel: '/muestras/cortejo.jpg',
};

/** Ejemplo fijo de la barra del día para el inicio: una novia, su mamá y una dama, listas a las 16:00. */
const h = (hh: number, mm = 0) => hh * 60 + mm;
const SAMPLE_LANES: ScheduleLane[] = [
  {
    worker: 1,
    slots: [
      { participantId: 'n', label: 'Novia · maquillaje', category: 'makeup_bridal', startMin: h(12, 30), endMin: h(14) },
      { participantId: 'n', label: 'Novia · peinado', category: 'hair_bridal', startMin: h(14), endMin: h(15, 30) },
    ],
  },
  {
    worker: 2,
    slots: [
      { participantId: 'm', label: 'Mamá', category: 'makeup_social', startMin: h(12, 30), endMin: h(13, 45) },
      { participantId: 'd', label: 'Dama', category: 'makeup_social', startMin: h(13, 45), endMin: h(15) },
    ],
  },
];

/** Una tarjeta por profesional mientras alcance; si faltan, completa con otros servicios. */
function onePerPro(list: Listing[], max: number, skip = new Set<string>()): Listing[] {
  const key = (l: Listing) => l.pro.id + l.service.id;
  const pool = list.filter((l) => !skip.has(key(l)));
  const seen = new Set<string>();
  const first = pool.filter((l) => (seen.has(l.pro.id) ? false : (seen.add(l.pro.id), true)));
  const rest = pool.filter((l) => !first.includes(l));
  return [...first, ...rest].slice(0, max);
}

const PROMISES = [
  { title: 'Reservas con el 50%', text: 'El resto se paga el día del evento, antes de comenzar.' },
  { title: 'Traslado incluido', text: 'El precio que ves ya suma lo que cobra por ir a tu comuna.' },
  { title: 'Devolución total', text: 'Si cancelas con más de 7 días, o si la profesional no puede.' },
  { title: 'Profesionales revisadas', text: 'Identidad, experiencia, higiene del kit y portafolio propio.' },
];

export default function Home() {
  const { state, ready } = useStore();
  if (!ready) return <Loading label="Cargando la tienda…" />;

  const commune = state.draft?.commune;
  const bridal = onePerPro(filterListings(state.pros, { text: 'novia', sort: 'relevance' }), 4);
  const shown = new Set(bridal.map((l) => l.pro.id + l.service.id));
  const top = onePerPro(filterListings(state.pros, { sort: 'rating', commune }), 8, shown);
  const countByGroup = (g: string) => filterListings(state.pros, { group: g }).length;

  return (
    <>
      <section className="bg-white">
        <Container className="grid grid-cols-1 items-center gap-8 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:py-12">
          <div>
            <p className="text-sm font-semibold text-brand-dark">Belleza a domicilio para eventos</p>
            <h1 className="mt-2 text-[clamp(2rem,4.2vw,3.25rem)] font-bold leading-[1.05] tracking-tight">
              Todas listas a la hora, <span className="text-brand">donde te preparas</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg text-ink-soft">
              Maquillaje, peinado, uñas, barbería y masajes en tu casa, tu hotel o el centro de eventos. Nos dices a qué hora tienen que estar listas y te mostramos quién llega a tiempo y cuánto cuesta todo, traslado incluido.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <LinkButton href="/evento" className="px-6">
                {state.draft ? 'Seguir con mi evento' : 'Armar mi evento'}
              </LinkButton>
              <LinkButton href="/buscar" variant="outline">
                Ver todos los servicios
              </LinkButton>
            </div>
          </div>

          <div className="relative md:pb-16">
            <Photo src="/muestras/sala-novias.jpg" alt="Sala de novias de un centro de eventos con el puesto de maquillaje armado" ratio="16 / 10" priority className="rounded-[var(--radius-box)]" />
            <figure className="relative -mt-10 mx-3 rounded-[var(--radius-box)] bg-white p-4 shadow-[0_10px_30px_rgb(31_26_29/0.18)] md:absolute md:bottom-0 md:left-[-2rem] md:mx-0 md:mt-0 md:w-[24rem]">
              <figcaption className="mb-3 flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold">Matrimonio · sábado</span>
                <span className="rounded bg-brand-soft px-1.5 py-0.5 text-xs font-semibold text-brand-dark">Ejemplo</span>
              </figcaption>
              <Timeline lanes={SAMPLE_LANES} arrivalMin={h(12)} readyMin={h(16)} compact />
              <p className="mt-2 text-xs text-ink-soft">Así ves tu día antes de pagar: quién atiende a quién y a qué hora terminan.</p>
            </figure>
          </div>
        </Container>
      </section>

      <section aria-label="Cómo funciona el pago" className="border-y border-line bg-white">
        <Container className="grid grid-cols-1 gap-x-6 gap-y-4 py-5 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map((p) => (
            <div key={p.title} className="lg:border-l lg:border-line lg:pl-5 lg:first:border-l-0 lg:first:pl-0">
              <p className="font-semibold">{p.title}</p>
              <p className="mt-0.5 text-sm text-ink-soft">{p.text}</p>
            </div>
          ))}
        </Container>
      </section>

      <Container className="py-8">
        <h2 className="mb-4 text-xl font-semibold">Elige un servicio</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORY_GROUPS.map((g) => {
            const Icon = SERVICE_ICON[g];
            const n = countByGroup(g);
            return (
              <li key={g}>
                <Link href={`/buscar?g=${encodeURIComponent(g)}`} className="box lift group block overflow-hidden">
                  <Photo src={GROUP_PHOTO[g]!} alt="" ratio="4 / 3" label={false} />
                  <span className="flex items-center gap-2 px-3 py-2.5">
                    <Icon className="h-5 w-5 shrink-0 text-brand" />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold group-hover:text-brand-dark">{g}</span>
                      <span className="block text-xs text-ink-soft">{n === 1 ? '1 servicio' : `${n} servicios`}</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs text-ink-soft">Fotos de muestra.</p>
      </Container>

      <section className="bg-white">
        <Container className="py-8">
          <div className="mb-4">
            <h2 className="text-xl font-semibold">Parte con tu tipo de evento</h2>
            <p className="mt-1 text-sm text-ink-soft">Cargamos las personas y los servicios de siempre. Después agregas, quitas o cambias la hora.</p>
          </div>
          <ul className="-mx-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto px-3 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {EVENT_TEMPLATES.map((t, i) => (
              <li key={t.id} className={`w-[70%] shrink-0 snap-start sm:w-auto ${i === 0 ? 'lg:col-span-2 lg:row-span-2' : ''}`}>
                <Link href={`/evento?plantilla=${t.id}`} className="group relative block h-full overflow-hidden rounded-[var(--radius-box)] bg-ink text-white">
                  <Photo src={TEMPLATE_PHOTO[t.id] ?? GROUP_PHOTO.Maquillaje!} alt="" ratio="4 / 3" label={false} className="transition-opacity group-hover:opacity-90" />
                  <span className="absolute inset-x-0 bottom-0 bg-ink/80 px-3 py-2.5">
                    <span className={`block font-semibold ${i === 0 ? 'lg:text-xl' : ''}`}>{t.label}</span>
                    <span className="block text-xs text-white/85">
                      {t.people.length} {t.people.length === 1 ? 'persona' : 'personas'} · listas a las {t.readyBy}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
            <li className="w-[70%] shrink-0 snap-start sm:col-span-2 sm:w-auto">
              <Link href="/evento" className="flex h-full min-h-32 flex-col justify-center rounded-[var(--radius-box)] border border-dashed border-[#b9b3b6] bg-page p-5 hover:border-brand">
                <span className="font-semibold">Otro tipo de evento</span>
                <span className="mt-1 text-sm text-ink-soft">Ármalo desde cero: suma a cada persona y elige qué se hace.</span>
                <span className="link mt-2 text-sm font-semibold">Armar mi evento</span>
              </Link>
            </li>
          </ul>
        </Container>
      </section>

      {bridal.length > 0 && (
        <Container className="py-8">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-xl font-semibold">Para novias</h2>
            <Link href="/buscar?q=novia" className="link text-sm">
              Ver todo para novias
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {bridal.map((l) => (
              <ListingCard key={l.pro.id + l.service.id} listing={l} commune={commune} />
            ))}
          </div>
        </Container>
      )}

      {top.length > 0 && (
        <Container className="py-8">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-xl font-semibold">{commune ? `Mejor calificadas que van a ${commune}` : 'Mejor calificadas'}</h2>
            <Link href="/buscar?orden=rating" className="link text-sm">
              Ver más
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {top.map((l) => (
              <ListingCard key={l.pro.id + l.service.id} listing={l} commune={commune} />
            ))}
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Pagos, cancelaciones y devoluciones:{' '}
            <Link href="/terminos" className="link">
              lee la política completa
            </Link>
            .
          </p>
        </Container>
      )}

      <Container className="pb-10 pt-4">
        <div className="grid overflow-hidden rounded-[var(--radius-box)] bg-ink text-white md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="flex flex-col items-start justify-center gap-4 p-6 sm:p-8">
            <div>
              <p className="text-2xl font-semibold leading-tight">¿Maquillas, peinas, haces uñas, barbería o masajes?</p>
              <p className="mt-2 max-w-md text-white/80">Publica tus servicios, elige a qué comunas vas y cuánto cobras por el traslado, y recibe reservas con el abono ya pagado.</p>
            </div>
            <LinkButton href="/registro-profesional">Postular como profesional</LinkButton>
          </div>
          <Photo src="/muestras/cortejo.jpg" alt="Maquilladora preparando a una invitada frente al espejo" ratio="16 / 10" className="hidden md:block" />
        </div>
      </Container>
    </>
  );
}
