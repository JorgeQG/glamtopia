import { Box, Container, Crumbs } from '@/components/ui';

export const metadata = { title: 'Términos y cancelación · Glamtopía' };

export default function Terms() {
  return (
    <Container className="max-w-3xl pb-6">
      <Crumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Términos y cancelación' }]} />
      <Box className="space-y-5 leading-relaxed">
        <div>
          <h1 className="text-2xl font-semibold">Términos y política de cancelación</h1>
          <p className="mt-1 rounded-[var(--radius-box)] bg-warn-soft p-3 text-sm text-warn">Borrador del prototipo, escrito según lo que hace el sistema. Debe revisarlo un abogado antes de operar.</p>
        </div>
        <section>
          <h2 className="mb-1 text-lg font-semibold">Cómo funciona una reserva</h2>
          <p>Pagas el 50% del total para reservar (o el total, si eliges pagar todo). Con ese pago la reserva queda confirmada. Cada profesional tiene hasta el final del día siguiente para confirmar que recibió la información. El día del evento se paga el saldo antes de comenzar.</p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">Cancelación</h2>
          <ul className="list-inside list-disc space-y-1">
            <li>Más de 7 días antes del evento: te devolvemos el 100% de lo pagado.</li>
            <li>7 días o menos: pierdes el abono (50%) y no se cobra el saldo; si ya lo pagaste, te lo devolvemos.</li>
            <li>Si la profesional no puede atenderte, te devolvemos el 100%, en cualquier momento.</li>
          </ul>
          <p className="mt-2">No aplica el derecho de retracto (Ley 19.496, art. 3 bis): rige esta política de cancelación.</p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">Alergias y salud</h2>
          <p>Debes informar alergias, piel sensible o uso de lentes de contacto antes de pagar. Si las informas, la profesional puede pedir una prueba de parche. Una reacción se reporta desde la reserva y el equipo la revisa caso a caso.</p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">Prueba de novia</h2>
          <p>Si la profesional exige prueba previa para servicios de novia, la reserva no puede comenzar el día del evento sin ella. Se agenda por los mensajes de la reserva.</p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">Opiniones y fotos</h2>
          <p>Solo opina quien contrató y terminó el servicio, una vez, hasta 30 días después. Una foto del resultado se publica solo si todas las personas que aparecen dieron permiso.</p>
        </section>
      </Box>
    </Container>
  );
}
