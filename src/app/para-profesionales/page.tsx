import { Box, Container, Crumbs, LinkButton, Photo } from '@/components/ui';

export const metadata = { title: 'Trabaja con Glamtopía' };

const RULES = [
  { t: 'Te llegan reservas ya pagadas', d: 'La clienta paga el 50% al reservar y el saldo el día del evento, antes de que empieces. Tú confirmas que recibiste la información antes del final del día siguiente.' },
  { t: 'Tú pones precios, comunas y horario', d: 'Precio y minutos por persona en cada servicio, cobro de traslado por comuna, días cerrados y un recargo si empiezas antes de las 7:00.' },
  { t: 'Grupos grandes con tu equipo', d: 'Si trabajas con asistentes, declara cuántas manos son y te ofrecemos cortejos más grandes con un cronograma que llega a tiempo.' },
  { t: 'Tú eliges tu comisión', d: 'Entre 15% y 30% del valor sin IVA. Más comisión te sube en la búsqueda, pero tu calificación pesa más (65%).' },
  { t: 'Te pagamos martes y viernes', d: 'Por transferencia, por los servicios ya realizados, a una cuenta a tu nombre.' },
];

export default function ForPros() {
  return (
    <Container className="pb-6">
      <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Trabaja con nosotras' }]} />
      <section className="box grid grid-cols-1 items-center gap-6 p-4 sm:p-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <h1 className="text-3xl font-bold leading-tight">Llena tu agenda de novias, graduaciones y producciones</h1>
          <p className="mt-3 text-ink-soft">Para maquilladoras, peluqueras, manicuristas, barberos y especialistas en cejas y pestañas que van a casas, hoteles y centros de eventos.</p>
          <LinkButton href="/registro-profesional" className="mt-5">Postular como profesional</LinkButton>
        </div>
        <Photo src="/muestras/cortejo.jpg" alt="Maquilladora trabajando con una dama de honor en un hotel" ratio="4 / 3" className="rounded-[var(--radius-box)]" priority />
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Box as="section">
          <h2 className="mb-3 text-xl font-semibold">Cómo funciona</h2>
          <dl className="space-y-4">
            {RULES.map((r) => (
              <div key={r.t}>
                <dt className="font-semibold">{r.t}</dt>
                <dd className="text-sm text-ink-soft">{r.d}</dd>
              </div>
            ))}
          </dl>
        </Box>
        <Box as="section">
          <h2 className="mb-3 text-xl font-semibold">Para postular necesitas</h2>
          <ul className="list-inside list-disc space-y-1 text-sm">
            <li>Cédula de identidad y certificado de antecedentes</li>
            <li>Certificado de estudios o carta de experiencia</li>
            <li>Al menos 3 fotos de tu trabajo, con permiso de quien aparece</li>
            <li>Cómo limpias y esterilizas tu kit</li>
            <li>Cuenta bancaria a tu nombre y boleta de honorarios</li>
          </ul>
          <p className="mt-3 text-sm text-ink-soft">Rechazar una reserva pagada o no confirmarla a tiempo tiene penalización según tu reputación: de una advertencia a la suspensión.</p>
        </Box>
      </div>
    </Container>
  );
}
