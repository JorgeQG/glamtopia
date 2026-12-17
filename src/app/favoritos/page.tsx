'use client';

import { ProCard } from '@/components/cards';
import { Container, Crumbs, Empty, LinkButton, Loading } from '@/components/ui';
import { fromPrice } from '@/lib/domain/listings';
import { clp } from '@/lib/domain/pricing';
import { useStore } from '@/lib/store';

export default function Favorites() {
  const { state, ready } = useStore();
  if (!ready) return <Loading label="Cargando favoritos…" />;
  const pros = state.pros.filter((p) => state.favorites.includes(p.id));
  return (
    <Container className="pb-6">
      <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Favoritos' }]} />
      <h1 className="mb-3 text-2xl font-semibold">Favoritos</h1>
      {pros.length === 0 ? (
        <Empty title="Todavía no guardas profesionales" action={<LinkButton href="/buscar">Buscar profesionales</LinkButton>}>
          Toca el corazón en una publicación para guardarla y compararla después.
        </Empty>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {pros.map((p) => {
            const from = fromPrice(p);
            return (
              <li key={p.id}>
                <ProCard pro={p}>
                  <p className="text-sm">{from !== null ? `Desde ${clp(from)} por persona` : 'Sin servicios publicados'}</p>
                  {(p.suspended || p.verification !== 'verified') && <p className="text-xs text-bad">No disponible por ahora</p>}
                </ProCard>
              </li>
            );
          })}
        </ul>
      )}
    </Container>
  );
}
