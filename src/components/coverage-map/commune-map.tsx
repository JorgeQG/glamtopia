'use client';

/**
 * Mapa de comunas en SVG, traído de Eatopía. Con el mouse se arrastra y se
 * acerca con la rueda; en el teléfono un dedo desplaza la página y dos mueven
 * el mapa, para que nunca atrape el scroll.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { Commune } from '@/lib/domain/catalog';
import type { RegionMap } from './types';

interface View {
  x: number;
  y: number;
  s: number;
}

export interface CommunePaint {
  fill: string;
  ink: string;
}

/** Un toque que se mueve menos que esto (px) es un toque, no un arrastre. */
const TAP_SLOP = 8;
const MIN_SPAN = 100;
const LABEL_PX = 11;
const URBAN_PAD = 0.1;

function fit(box: readonly number[], pad = 0.06): View {
  const [x = 0, y = 0, w = 1, h = 1] = box;
  const s = Math.max(w, h) * (1 + pad * 2);
  return { x: x + w / 2 - s / 2, y: y + h / 2 - s / 2, s };
}

function clampView(v: View, map: RegionMap): View {
  const s = Math.min(Math.max(v.s, MIN_SPAN), Math.max(map.width, map.height) * 1.15);
  const cx = Math.min(Math.max(v.x + v.s / 2, 0), map.width);
  const cy = Math.min(Math.max(v.y + v.s / 2, 0), map.height);
  return { x: cx - s / 2, y: cy - s / 2, s };
}

/** Acerca por `factor` (<1 = más cerca) dejando quieto el punto (fx, fy), en fracciones del marco. */
function zoomAt(v: View, factor: number, fx = 0.5, fy = 0.5): View {
  const s = v.s * factor;
  return { x: v.x + (v.s - s) * fx, y: v.y + (v.s - s) * fy, s };
}

export function CommuneMap({ map, urbanName, paintOf, onPick, describe, caption }: {
  map: RegionMap;
  urbanName: string;
  paintOf: (c: Commune) => CommunePaint | null;
  /** Sin esto el mapa es solo para mirar. */
  onPick?: (c: Commune) => void;
  /** Lo que lee un lector de pantalla después del nombre: "sin costo", "no cubierta"… */
  describe: (c: Commune) => string;
  caption?: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(() => fit(map.urban, URBAN_PAD));
  const [framePx, setFramePx] = useState(360);
  const readOnly = !onPick;

  useEffect(() => setView(fit(map.urban, URBAN_PAD)), [map]);

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => entry && setFramePx(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const move = useCallback((fn: (v: View) => View) => setView((v) => clampView(fn(v), map)), [map]);

  // El oyente no puede ser pasivo: tiene que frenar el scroll de la página.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (readOnly && !e.ctrlKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      move((v) => zoomAt(v, Math.exp(e.deltaY * 0.0015), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [move, readOnly]);

  const gesture = useRef({ moved: 0, name: null as string | null, multi: false, x: 0, y: 0 });
  const dragging = useRef(false);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return;
    gesture.current = { moved: 0, name: (e.target as Element).getAttribute('data-name'), multi: false, x: e.clientX, y: e.clientY };
    if (e.pointerType !== 'touch') {
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return;
    const g = gesture.current;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    g.x = e.clientX;
    g.y = e.clientY;
    g.moved += Math.hypot(dx, dy);
    if (!dragging.current || g.moved <= TAP_SLOP) return;
    const width = e.currentTarget.getBoundingClientRect().width;
    move((v) => ({ ...v, x: v.x - (dx * v.s) / width, y: v.y - (dy * v.s) / width }));
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return;
    dragging.current = false;
    const g = gesture.current;
    if (!g.multi && g.moved <= TAP_SLOP && g.name) onPick?.(g.name as Commune);
  };
  const onPointerCancel = () => {
    dragging.current = false;
    gesture.current.name = null;
  };

  // Dos dedos: solo un touchmove no pasivo evita que la página se mueva debajo.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let last: { x: number; y: number; d: number } | null = null;
    const read = (t: TouchList) => {
      const a = t[0]!;
      const b = t[1]!;
      return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
    };
    const onStart = (e: TouchEvent) => {
      if (e.touches.length < 2) return;
      gesture.current.multi = true;
      last = read(e.touches);
    };
    const onMove = (e: TouchEvent) => {
      if (e.touches.length < 2 || !last) return;
      if (e.cancelable) e.preventDefault();
      const now = read(e.touches);
      const prev = last;
      last = now;
      const r = el.getBoundingClientRect();
      move((v) => {
        const unit = v.s / r.width;
        const panned = { ...v, x: v.x - (now.x - prev.x) * unit, y: v.y - (now.y - prev.y) * unit };
        return zoomAt(panned, now.d > 0 ? prev.d / now.d : 1, (now.x - r.left) / r.width, (now.y - r.top) / r.height);
      });
    };
    const onEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) last = null;
    };
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, [move]);

  const px = framePx / view.s;
  const stop = (e: PointerEvent) => e.stopPropagation();

  return (
    <div>
      <div
        ref={frame}
        className="relative aspect-square w-full select-none overflow-hidden rounded-[var(--radius-box)] border border-line bg-page [touch-action:pan-x_pan-y]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <svg viewBox={`${view.x} ${view.y} ${view.s} ${view.s}`} className="block h-full w-full cursor-grab active:cursor-grabbing" role={readOnly ? 'img' : 'group'} aria-label={`Mapa de comunas, región ${map.name}`}>
          {map.communes.map((c) => {
            const name = c.name as Commune;
            const paint = paintOf(name);
            return (
              <path
                key={c.slug}
                d={c.d}
                data-name={c.name}
                {...(onPick && {
                  role: 'button',
                  tabIndex: 0,
                  'aria-label': `${c.name}, ${describe(name)}`,
                  onKeyDown: (e: KeyboardEvent) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    e.preventDefault();
                    onPick(name);
                  },
                })}
                style={{ fill: paint?.fill ?? '#ffffff' }}
                stroke={paint ? '#ffffff' : '#b9b3b6'}
                strokeWidth={1 / px}
                strokeLinejoin="round"
                className={onPick ? 'commune cursor-pointer hover:opacity-80' : undefined}
              />
            );
          })}
          <g className="pointer-events-none" fontSize={LABEL_PX / px} textAnchor="middle" dominantBaseline="central" aria-hidden="true">
            {map.communes.map((c) => {
              // Solo donde el nombre cabe dentro de la comuna con este acercamiento.
              if (c.size[0] * px <= c.name.length * LABEL_PX * 0.55 + 6 || c.size[1] * px <= LABEL_PX * 2) return null;
              const paint = paintOf(c.name as Commune);
              // El borde del color de su comuna mantiene legible un nombre que se asoma a la vecina.
              return (
                <text key={c.slug} x={c.label[0]} y={c.label[1]} stroke={paint?.fill ?? '#ffffff'} strokeWidth={3 / px} strokeLinejoin="round" paintOrder="stroke" style={{ fill: paint?.ink ?? '#5c5559', fontWeight: 600 }}>
                  {c.name}
                </text>
              );
            })}
          </g>
        </svg>
        <div className="absolute right-2 top-2 flex flex-col overflow-hidden rounded-[var(--radius-box)] border border-line bg-white">
          <button type="button" aria-label="Acercar" onPointerDown={stop} onClick={() => move((v) => zoomAt(v, 0.6))} className="flex h-11 w-11 items-center justify-center hover:bg-page">
            <Plus aria-hidden="true" className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Alejar" onPointerDown={stop} onClick={() => move((v) => zoomAt(v, 1 / 0.6))} className="flex h-11 w-11 items-center justify-center border-t border-line hover:bg-page">
            <Minus aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <div className="absolute bottom-2 left-2 flex gap-1.5">
          <button type="button" onPointerDown={stop} onClick={() => setView(fit(map.urban, URBAN_PAD))} className="min-h-11 rounded-[var(--radius-box)] border border-line bg-white px-3 text-xs font-semibold hover:bg-page">
            {urbanName}
          </button>
          <button type="button" onPointerDown={stop} onClick={() => move(() => fit([0, 0, map.width, map.height], 0.02))} className="min-h-11 rounded-[var(--radius-box)] border border-line bg-white px-3 text-xs font-semibold hover:bg-page">
            Toda la región
          </button>
        </div>
      </div>
      {caption && <p className="mt-2 min-h-5 text-sm text-ink-soft" aria-live="polite">{caption}</p>}
    </div>
  );
}
