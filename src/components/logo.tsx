/**
 * Marca de Glamtopía: un espejo de tocador con ampolletas que forma la "g".
 * La ampolleta del centro va en ámbar (el acento de la marca): la luz encendida.
 * Hereda el color del texto (currentColor) para el aro, la cola y las otras luces.
 */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="30" cy="28" r="13.5" fill="none" stroke="currentColor" strokeWidth="6" />
      <path d="M43.5 28V44a10.5 10.5 0 0 1-10.5 10.5H22" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      <circle cx="8.3" cy="28" r="3.1" fill="currentColor" />
      <circle cx="14.66" cy="12.66" r="3.1" fill="currentColor" />
      <circle cx="30" cy="6.3" r="3.1" fill="var(--color-accent)" />
      <circle cx="45.34" cy="12.66" r="3.1" fill="currentColor" />
      <circle cx="51.7" cy="28" r="3.1" fill="currentColor" />
    </svg>
  );
}
