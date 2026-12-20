import type { SVGProps } from 'react';
import type { CATEGORY_GROUPS } from '@/lib/domain/catalog';

/**
 * Íconos propios de cada grupo de servicios. Trazo de 1,6 px sobre 24×24,
 * puntas redondeadas, en currentColor para que tomen el color del texto.
 */
type Props = SVGProps<SVGSVGElement>;

const base = (p: Props) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...p,
});

/** Labial: barra en bisel, casquillo y tubo. */
export function MakeupIcon(p: Props) {
  return (
    <svg {...base(p)}>
      <path d="M9.5 9.5V5.2L14.5 2.8v6.7" />
      <rect x="8.5" y="9.5" width="7" height="3.5" rx="0.6" />
      <rect x="7.5" y="13" width="9" height="8.5" rx="1.2" />
      <path d="M7.5 16h9" />
    </svg>
  );
}

/** Secador de pelo: cuerpo, boquilla, mango y aire. */
export function HairIcon(p: Props) {
  return (
    <svg {...base(p)}>
      <path d="M3 9.2a4.2 4.2 0 0 1 4.2-4.2H14v8.4H7.2A4.2 4.2 0 0 1 3 9.2Z" />
      <path d="M14 6.6h3.5v5.2H14" />
      <circle cx="7.2" cy="9.2" r="1.4" />
      <path d="M8.8 13.4 10 20.5a1 1 0 0 0 1 .8h1.3a.8.8 0 0 0 .8-.9l-1-7" />
      <path d="M19.8 7.4h1.7M19.8 9.2h2.4M19.8 11h1.7" />
    </svg>
  );
}

/** Navaja de barbero abierta. */
export function BarberIcon(p: Props) {
  return (
    <svg {...base(p)}>
      <path d="M4 13.5 13.2 4.3a2.3 2.3 0 0 1 3.3 3.2L7.2 16.8Z" />
      <path d="M10.6 12.9l9 6.1a1.5 1.5 0 0 1-1.7 2.4l-8.6-6.6" />
      <circle cx="10.4" cy="13.6" r="0.6" />
    </svg>
  );
}

/** Frasco de esmalte con pincel en la tapa. */
export function NailsIcon(p: Props) {
  return (
    <svg {...base(p)}>
      <rect x="9.6" y="2.5" width="4.8" height="6" rx="1" />
      <path d="M10.4 8.5h3.2v2.2h-3.2Z" />
      <path d="M8.2 10.7h7.6a2 2 0 0 1 2 2V19a2.5 2.5 0 0 1-2.5 2.5H8.7A2.5 2.5 0 0 1 6.2 19v-6.3a2 2 0 0 1 2-2Z" />
      <path d="M9 15.5c1.8-.9 4.2-.9 6 0" />
    </svg>
  );
}

/** Ojo con ceja y pestañas. */
export function BrowsIcon(p: Props) {
  return (
    <svg {...base(p)}>
      <path d="M4 6.2c3-2 8.5-2.6 16 .2" />
      <path d="M2.5 14c3.2-4.4 15.8-4.4 19 0-3.2 4.4-15.8 4.4-19 0Z" />
      <circle cx="12" cy="14" r="2.4" />
      <path d="M6.2 11.1 5 9.3M9.7 10.1 9.3 8M14.3 10.1l.4-2.1M17.8 11.1l1.2-1.8" />
    </svg>
  );
}

/** Piedras de masaje apiladas con una hoja. */
export function SpaIcon(p: Props) {
  return (
    <svg {...base(p)}>
      <ellipse cx="11" cy="18.6" rx="7.2" ry="2.6" />
      <ellipse cx="11" cy="13.4" rx="5.2" ry="2.3" />
      <ellipse cx="11" cy="8.9" rx="3.4" ry="1.9" />
      <path d="M15.6 6.4c.7-2.2 2.6-3.6 5-3.6-.1 2.4-1.8 4.2-4.2 4.5" />
      <path d="M15.6 6.4c.9-.4 1.8-.9 2.6-1.6" />
    </svg>
  );
}

export const SERVICE_ICON: Record<(typeof CATEGORY_GROUPS)[number], (p: Props) => React.JSX.Element> = {
  Maquillaje: MakeupIcon,
  Peluquería: HairIcon,
  Barbería: BarberIcon,
  Uñas: NailsIcon,
  'Cejas y pestañas': BrowsIcon,
  'Masajes y spa': SpaIcon,
};
