import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';
import { StoreProvider } from '@/lib/store';
import { SiteHeader } from '@/components/site-header';
import { testProfiles } from '@/lib/test-access';
import { Container } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Glamtopía: maquillaje, peinado y uñas en tu casa, hotel o centro de eventos',
  description: 'Reserva maquilladoras, peluqueras, manicuristas, barberos y masajistas verificados que van a donde te preparas. Precio total antes de pagar.',
};

export const viewport: Viewport = { themeColor: '#b3245f', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <StoreProvider>
          <SiteHeader profiles={testProfiles()} />
          <main className="flex-1">{children}</main>
          <footer className="mt-12 bg-white py-8 text-sm text-ink-soft">
            <Container className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-lg font-bold text-brand">glamtopía</p>
                <p className="mt-1 max-w-sm">Prototipo. Los pagos son simulados y las profesionales, opiniones y fotos son de muestra.</p>
              </div>
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                <li><Link className="link" href="/terminos">Términos y cancelación</Link></li>
                <li><Link className="link" href="/para-profesionales">Trabaja con nosotras</Link></li>
                <li><Link className="link" href="/perfiles">Perfiles vs. Eatopía</Link></li>
              </ul>
            </Container>
          </footer>
        </StoreProvider>
      </body>
    </html>
  );
}
