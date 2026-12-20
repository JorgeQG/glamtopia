import { Container, Empty, LinkButton } from './ui';

/** Pantalla para quien llega sin sesión a algo que es de su cuenta. */
export function SignInFirst({ next, title = 'Ingresa para ver esto' }: { next: string; title?: string }) {
  return (
    <Container className="py-10">
      <Empty
        title={title}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <LinkButton href={`/ingresar?next=${encodeURIComponent(next)}`}>Ingresar</LinkButton>
            <LinkButton href={`/ingresar?modo=crear&next=${encodeURIComponent(next)}`} variant="outline">Crear cuenta</LinkButton>
          </div>
        }
      >
        Tus reservas, mensajes y avisos quedan guardados en tu cuenta.
      </Empty>
    </Container>
  );
}
