'use client';

import Link from 'next/link';
import { ListingCard } from '@/components/cards';
import { Container, LinkButton, Loading, Photo } from '@/components/ui';
import { CATEGORY_GROUPS } from '@/lib/domain/catalog';
import { filterListings } from '@/lib/domain/listings';
import { GROUP_PHOTO } from '@/lib/data/photos';
import { EVENT_TEMPLATES } from '@/lib/data/templates';
import { useStore } from '@/lib/store';

export default function Home() {
  const { state, ready } = useStore();
  if (!ready) return <Loading label="Cargando la tienda…" />;

  const commune = state.draft?.commune;
  const bridal = filterListings(state.pros, { text: 'novia', sort: 'relevance' }).slice(0, 4);
  const top = filterListings(state.pros, { sort: 'rating', commune }).slice(0, 8);

  return (
    <>
      <section className="bg-white">
        <Container className="grid grid-cols-1 items-center gap-6 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:py-10">
          <div>
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">Maquillaje, peinado, uñas y masajes donde te preparas</h1>
            <p className="mt-3 max-w-lg text-ink-soft">
              Tu casa, tu hotel o el centro de eventos. Dinos a qué hora tienen que estar todas listas y te mostramos quién llega a tiempo y cuánto cuesta todo, traslado incluido.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <LinkButton href="/evento">{state.draft ? 'Seguir con mi evento' : 'Armar mi evento'}</LinkButton>
              <LinkButton href="/buscar" variant="outline">
                Ver todos los servicios
              </LinkButton>
            </div>
          </div>
          <Photo src="/muestras/sala-novias.jpg" alt="Sala de novias de un centro de eventos con el puesto de maquillaje armado" ratio="16 / 9" priority className="rounded-[var(--radius-box)]" />
        </Container>
      </section>

      <Container className="py-6">
        <h2 className="mb-3 text-xl font-semibold">Categorías</h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {CATEGORY_GROUPS.map((g) => (
            <li key={g}>
              <Link href={`/buscar?g=${encodeURIComponent(g)}`} className="group flex flex-col items-center gap-2 text-center text-sm">
                <span className="block w-full max-w-28 overflow-hidden rounded-full ring-2 ring-transparent group-hover:ring-brand">
                  <Photo src={GROUP_PHOTO[g]!} alt="" ratio="1 / 1" label={false} />
                </span>
                <span className="font-medium">{g}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-ink-soft">Fotos de muestra.</p>
      </Container>

      <Container className="py-6">
        <div className="box p-4 sm:p-6">
          <h2 className="text-xl font-semibold">Parte con tu tipo de evento</h2>
          <p className="mt-1 text-sm text-ink-soft">Cargamos las personas y servicios típicos; después los ajustas.</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {EVENT_TEMPLATES.map((t) => (
              <li key={t.id}>
                <Link href={`/evento?plantilla=${t.id}`} className="chip">
                  {t.label} <span className="text-ink-soft">· {t.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>

      {bridal.length > 0 && (
        <Container className="py-6">
          <div className="mb-3 flex items-baseline justify-between">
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

      <Container className="py-6">
        <section className="grid gap-3 md:grid-cols-3">
          <div className="box p-5 md:col-span-2">
            <h2 className="text-lg font-semibold">Cómo se paga</h2>
            <p className="mt-2 text-sm text-ink-soft">
              Reservas con el 50% y pagas el resto el día del evento, antes de que comiencen. Si cancelas más de 7 días antes te devolvemos todo; después se pierde el abono. Si la profesional no puede, te devolvemos el 100%.
            </p>
            <Link href="/terminos" className="link mt-2 inline-block text-sm">
              Leer la política completa
            </Link>
          </div>
          <div className="box p-5">
            <h2 className="text-lg font-semibold">Profesionales revisadas</h2>
            <p className="mt-2 text-sm text-ink-soft">Revisamos identidad, estudios o experiencia, higiene del kit y que su portafolio sea suyo antes de mostrarlas.</p>
          </div>
        </section>
      </Container>

      <Container className="py-6">
        <div className="mb-3 flex items-baseline justify-between">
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
      </Container>

      <Container className="py-6">
        <div className="flex flex-col items-start gap-4 rounded-[var(--radius-box)] bg-ink p-6 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xl font-semibold">¿Maquillas, peinas, haces uñas o barbería?</p>
            <p className="mt-1 text-white/80">Publica tus servicios, elige tus comunas y recibe reservas ya pagadas.</p>
          </div>
          <LinkButton href="/registro-profesional">Postular como profesional</LinkButton>
        </div>
      </Container>
    </>
  );
}
