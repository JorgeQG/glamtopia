import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { clp } from '@/lib/domain/pricing';

const VARIANT = {
  primary: 'bg-brand text-white hover:bg-brand-dark active:bg-brand-dark',
  secondary: 'bg-brand-soft text-brand-dark hover:bg-[#f6d6e4] active:bg-[#f0c4d7]',
  outline: 'border border-[#b9b3b6] bg-white text-ink hover:border-brand active:bg-brand-soft',
  danger: 'border border-bad/50 bg-white text-bad hover:bg-bad-soft active:bg-bad-soft',
} as const;
type Variant = keyof typeof VARIANT;

const base = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-box)] px-4 font-semibold transition-colors disabled:opacity-45';

export function Button({ variant = 'primary', className = '', ...rest }: ComponentProps<'button'> & { variant?: Variant }) {
  return <button className={`${base} ${VARIANT[variant]} ${className}`} {...rest} />;
}

export function LinkButton({ href, variant = 'primary', className = '', children }: { href: string; variant?: Variant; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={`${base} ${VARIANT[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-3 sm:px-4 ${className}`}>{children}</div>;
}

export function Box({ children, className = '', as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'aside' | 'article' }) {
  return <As className={`box p-4 sm:p-6 ${className}`}>{children}</As>;
}

const TONE = {
  neutral: 'bg-[#efedee] text-ink-soft',
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-bad-soft text-bad',
  brand: 'bg-brand-soft text-brand-dark',
} as const;

export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold ${TONE[tone]}`}>{children}</span>;
}

export function Field({ label, children, hint, htmlFor }: { label: string; children: ReactNode; hint?: string; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

/** Estrellas con nombre accesible; sin calificación, dice que es nueva. */
export function Stars({ rating, count, size = 'sm' }: { rating: number | null; count?: number; size?: 'sm' | 'lg' }) {
  if (rating === null) return <span className="text-xs text-ink-soft">Nueva, sin opiniones todavía</span>;
  const full = Math.round(rating);
  const px = size === 'lg' ? 'text-xl' : 'text-sm';
  return (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={`${rating.toFixed(1)} de 5 estrellas${count !== undefined ? `, ${count} opiniones` : ''}`}>
      <span aria-hidden="true" className={`${px} leading-none tracking-tight`}>
        <span className="text-brand">{'★'.repeat(full)}</span>
        <span className="text-[#c9c3c6]">{'★'.repeat(5 - full)}</span>
      </span>
      {count !== undefined && (
        <span aria-hidden="true" className="text-ink-soft">
          ({count})
        </span>
      )}
    </span>
  );
}

export function Price({ value, size = 'md', suffix }: { value: number; size?: 'sm' | 'md' | 'lg'; suffix?: string }) {
  const s = { sm: 'text-lg', md: 'text-2xl', lg: 'text-4xl' }[size];
  return (
    <p className={`price ${s} leading-tight text-ink`}>
      {clp(value)}
      {suffix && <span className="ml-1 text-sm font-normal text-ink-soft">{suffix}</span>}
    </p>
  );
}

/** Estado vacío: dice por qué está vacío y qué hacer. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="box flex flex-col items-center gap-2 px-6 py-10 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && <p className="max-w-md text-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="py-16 text-center text-sm text-ink-soft">
      {label}
    </div>
  );
}

/** Foto de muestra: siempre con su rótulo mientras no haya fotos reales. */
export function Photo({ src, alt, className = '', priority = false, ratio = '4 / 5', label }: { src: string; alt: string; className?: string; priority?: boolean; ratio?: string; label?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-[#e4e0e2] ${className}`} style={{ aspectRatio: ratio }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={800} height={1000} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} className="absolute inset-0 h-full w-full object-cover" />
      {(label ?? src.startsWith('/muestras/')) && <span className="absolute bottom-1.5 left-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">Imagen de muestra</span>}
    </div>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (
    <span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-dark" style={{ width: size, height: size, fontSize: size / 2.6 }}>
      {initials}
    </span>
  );
}

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Ruta" className="py-3 text-sm text-ink-soft">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden="true">›</span>}
            {it.href ? (
              <Link href={it.href} className="link">
                {it.label}
              </Link>
            ) : (
              <span aria-current="page">{it.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Pestañas accesibles (role=tablist) para secciones dentro de una página. */
export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="-mx-3 mb-4 flex gap-1 overflow-x-auto border-b border-line px-3 sm:mx-0 sm:px-0">
      {items.map((it) => (
        <button
          key={it.id}
          role="tab"
          aria-selected={value === it.id}
          onClick={() => onChange(it.id)}
          className={`flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm ${value === it.id ? 'border-brand font-semibold text-brand-dark' : 'border-transparent text-ink-soft hover:text-ink'}`}
        >
          {it.label}
          {!!it.count && <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-ink">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}
