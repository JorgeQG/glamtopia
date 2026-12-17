import { Box, Container, Crumbs, LinkButton } from '@/components/ui';
import { PROFILE_SECTIONS } from '@/lib/data/profiles-analysis';

export const metadata = { title: 'Cómo cambian los perfiles respecto de Eatopía · Glamtopía' };

const DEMO_LINK = { client: '/evento', pro: '/panel', admin: '/admin', new: '/admin?s=recintos' } as const;

export default function Profiles() {
  return (
    <Container className="pb-6">
      <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Perfiles vs. Eatopía' }]} />
      <Box className="mb-4">
        <h1 className="text-2xl font-semibold">Cómo cambian los perfiles respecto de Eatopía</h1>
        <p className="mt-2 max-w-3xl text-ink-soft">
          Glamtopía usa la misma base que Eatopía (reserva pagada, comisión que elige el proveedor, abono y saldo, verificación y penalizaciones). Cambia qué se contrata y qué pasa el día del evento.
        </p>
      </Box>
      <div className="space-y-4">
        {PROFILE_SECTIONS.map((s) => (
          <Box as="section" key={s.id}>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">{s.title}</h2>
                <p className="mt-1 max-w-3xl text-sm text-ink-soft">{s.summary}</p>
              </div>
              <LinkButton href={DEMO_LINK[s.id]} variant="secondary">Verlo en la demo</LinkButton>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-page text-xs text-ink-soft">
                  <tr>
                    <th scope="col" className="w-36 p-2 font-semibold">Tema</th>
                    <th scope="col" className="p-2 font-semibold">Eatopía (chefs)</th>
                    <th scope="col" className="p-2 font-semibold">Glamtopía (belleza)</th>
                    <th scope="col" className="p-2 font-semibold">Por qué</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line align-top">
                  {s.rows.map((r) => (
                    <tr key={r.topic}>
                      <th scope="row" className="p-2 font-semibold">{r.topic}</th>
                      <td className="p-2 text-ink-soft">{r.eatopia}</td>
                      <td className="p-2">{r.glamtopia}</td>
                      <td className="p-2 text-ink-soft">{r.why}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Box>
        ))}
      </div>
    </Container>
  );
}
