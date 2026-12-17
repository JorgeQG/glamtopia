'use client';

import { REPUTATION_LEVELS, reputation } from '@/lib/domain/reputation';
import type { Pro } from '@/lib/domain/types';
import { useStore } from '@/lib/store';

/** Termómetro de reputación de cinco niveles; el texto dice el nivel, el color no es la única señal. */
export function ReputationBar({ pro }: { pro: Pro }) {
  const { state } = useStore();
  const rep = reputation(pro, state.bookings);
  return (
    <div>
      <div className="flex gap-1" aria-hidden="true">
        {REPUTATION_LEVELS.map((l, i) => (
          <span key={l.label} className={`flex-1 rounded-sm ${rep.level === i ? 'h-3' : 'h-2 self-center'}`} style={{ background: l.color, opacity: rep.level === i ? 1 : 0.22 }} />
        ))}
      </div>
      <p className="mt-1 text-xs text-ink-soft">
        {rep.level === null ? 'Sin reputación todavía: es nueva en Glamtopía.' : `Reputación ${REPUTATION_LEVELS[rep.level]!.label.toLowerCase()}`}
        {rep.penalties > 0 && ` · ${rep.penalties} ${rep.penalties === 1 ? 'falta registrada' : 'faltas registradas'}`}
      </p>
    </div>
  );
}
