import { categoryLabel } from '@/lib/domain/catalog';
import { fmtMinutes } from '@/lib/domain/schedule';
import type { ScheduleLane } from '@/lib/domain/types';

/**
 * La barra del día (motivo propio de Glamtopía, ver DESIGN.md): un carril por
 * persona del equipo, desde la llegada hasta "listas a las". Debajo, la misma
 * información como lista, que es la que leen los lectores de pantalla y la que
 * sirve en un teléfono angosto.
 */
export function Timeline({ lanes, arrivalMin, readyMin, compact = false }: { lanes: ScheduleLane[]; arrivalMin: number; readyMin: number; compact?: boolean }) {
  const span = Math.max(1, readyMin - arrivalMin);
  const pct = (m: number) => ((m - arrivalMin) / span) * 100;
  const shades = ['#b3245f', '#d0618e', '#8e1a4a', '#e48fb1'];
  return (
    <div className="space-y-2">
      <div aria-hidden="true" className="space-y-1.5">
        {lanes.map((lane) => (
          <div key={lane.worker} className="flex items-center gap-2">
            <span className="w-20 shrink-0 text-xs text-ink-soft">{lane.worker === 1 ? 'Profesional' : `Asistente ${lane.worker - 1}`}</span>
            <div className="relative h-7 flex-1 rounded bg-brand-soft">
              {lane.slots.map((s, i) => (
                <div
                  key={i}
                  className="absolute inset-y-0.5 flex items-center overflow-hidden rounded-sm px-1 text-[10px] font-medium text-white"
                  style={{ left: `${pct(s.startMin)}%`, width: `${pct(s.endMin) - pct(s.startMin)}%`, background: shades[i % shades.length] }}
                >
                  <span className="truncate">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="flex justify-between pl-22 text-xs text-ink-soft">
          <span>Llega {fmtMinutes(arrivalMin)}</span>
          <span className="font-semibold text-ink">Listas {fmtMinutes(readyMin)}</span>
        </div>
      </div>
      {!compact && (
        <details className="text-sm">
          <summary className="link min-h-9 py-1">Ver el cronograma por persona</summary>
          <ol className="mt-1 space-y-0.5 text-ink-soft">
            <li>{fmtMinutes(arrivalMin)} llega y arma su puesto</li>
            {lanes
              .flatMap((l) => l.slots.map((s) => ({ ...s, worker: l.worker })))
              .sort((a, b) => a.startMin - b.startMin)
              .map((s, i) => (
                <li key={i}>
                  {fmtMinutes(s.startMin)} a {fmtMinutes(s.endMin)}: {s.label}, {categoryLabel(s.category).toLowerCase()}
                  {lanes.length > 1 && ` (${s.worker === 1 ? 'profesional' : `asistente ${s.worker - 1}`})`}
                </li>
              ))}
            <li className="font-semibold text-ink">{fmtMinutes(readyMin)} todas listas</li>
          </ol>
        </details>
      )}
    </div>
  );
}
