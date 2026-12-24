'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import {
  CATEGORY_GROUPS, HAIR_CATEGORIES, HAIR_LENGTHS, PARTICIPANT_ROLES, SERVICE_CATEGORIES,
  SPACE_NEEDS, VENUE_TYPES, categoryLabel, type Commune, type ServiceCategoryId,
} from '@/lib/domain/catalog';
import { isBride } from '@/lib/domain/schedule';
import type { EventQuery, Participant } from '@/lib/domain/types';
import { useStore } from '@/lib/store';
import { CommuneOptions } from './commune-options';
import { Button, Field } from './ui';

function nextSaturday(weeksAhead = 6): string {
  const d = new Date();
  d.setDate(d.getDate() + weeksAhead * 7);
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
  return d.toISOString().slice(0, 10);
}

let seq = 0;
const newParticipant = (label: string, services: ServiceCategoryId[]): Participant => ({ id: `p${Date.now()}${seq++}`, label, services, hairLength: 'medium' });

export function defaultQuery(): EventQuery {
  return {
    venueType: 'event_center',
    commune: 'Las Condes',
    date: nextSaturday(),
    readyBy: '16:00',
    participants: [newParticipant('Novia', ['makeup_bridal', 'hair_bridal']), newParticipant('Dama de honor', ['makeup_social', 'hair_styling'])],
    missingSpace: [],
    wantsTrial: true,
  };
}

/**
 * El formulario del evento: dónde, cuándo, a qué hora listas, y quién se
 * prepara con qué. Es el "carrito" de Glamtopía antes de elegir profesionales.
 */
export function EventForm({ initial, submitLabel = 'Guardar y ver profesionales', onSaved }: { initial?: EventQuery | null; submitLabel?: string; onSaved?: () => void }) {
  const { setDraft } = useStore();
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState<EventQuery>(() => initial ?? defaultQuery());
  const [openId, setOpenId] = useState<string | null>(q.participants[0]?.id ?? null);
  const [error, setError] = useState('');

  const update = (patch: Partial<EventQuery>) => setQ((x) => ({ ...x, ...patch }));
  const updateP = (pid: string, patch: Partial<Participant>) => setQ((x) => ({ ...x, participants: x.participants.map((p) => (p.id === pid ? { ...p, ...patch } : p)) }));
  const toggleService = (p: Participant, c: ServiceCategoryId) => updateP(p.id, { services: p.services.includes(c) ? p.services.filter((s) => s !== c) : [...p.services, c] });

  const hasBride = q.participants.some(isBride);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!q.participants.length) return setError('Agrega al menos una persona.');
        const empty = q.participants.find((p) => !p.services.length);
        if (empty) {
          setOpenId(empty.id);
          return setError(`Elige al menos un servicio para ${empty.label}.`);
        }
        if (!q.date || q.date < today) return setError('Elige una fecha desde hoy en adelante.');
        setError('');
        setDraft({ ...q, wantsTrial: hasBride && q.wantsTrial });
        if (onSaved) onSaved();
        else router.push('/evento');
      }}
    >
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">¿Dónde se preparan?</legend>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {VENUE_TYPES.map((v) => (
            <button
              type="button"
              key={v.id}
              aria-pressed={q.venueType === v.id}
              onClick={() => update({ venueType: v.id })}
              className={`min-h-14 rounded-[var(--radius-box)] border px-3 py-2 text-left ${q.venueType === v.id ? 'border-brand bg-brand-soft' : 'border-[#b9b3b6] bg-white hover:border-brand'}`}
            >
              <span className="block text-sm font-semibold">{v.label}</span>
              <span className="block text-xs text-ink-soft">{v.hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Comuna" htmlFor={`${id}-c`}>
          <select id={`${id}-c`} className="field" value={q.commune} onChange={(e) => update({ commune: e.target.value as Commune })}>
            <CommuneOptions />
          </select>
        </Field>
        <Field label="Fecha" htmlFor={`${id}-d`}>
          <input id={`${id}-d`} className="field" type="date" min={today} value={q.date} onChange={(e) => update({ date: e.target.value })} />
        </Field>
        <Field label="Todas listas a las" htmlFor={`${id}-t`} hint="Calculamos hacia atrás a qué hora llegan.">
          <input id={`${id}-t`} className="field" type="time" step={900} value={q.readyBy} onChange={(e) => update({ readyBy: e.target.value })} />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Quiénes se preparan ({q.participants.length})</legend>
        <ul className="space-y-2">
          {q.participants.map((p, i) => {
            const open = openId === p.id;
            const needsHair = p.services.some((s) => HAIR_CATEGORIES.includes(s));
            return (
              <li key={p.id} className={`rounded-[var(--radius-box)] border ${open ? 'border-brand' : 'border-line'} bg-white`}>
                <div className="flex items-center gap-2 p-2">
                  <label htmlFor={`${id}-p${i}`} className="sr-only">Persona {i + 1}</label>
                  <select id={`${id}-p${i}`} className="field !w-auto !min-h-10 !py-1 text-sm" value={p.label} onChange={(e) => updateP(p.id, { label: e.target.value })}>
                    {PARTICIPANT_ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                  <button type="button" aria-expanded={open} className="min-h-10 min-w-0 flex-1 truncate text-left text-sm" onClick={() => setOpenId(open ? null : p.id)}>
                    {p.services.length ? p.services.map(categoryLabel).join(' + ') : <span className="text-bad">Elige sus servicios</span>}
                  </button>
                  <button type="button" aria-label={`Quitar a ${p.label}`} className="flex h-10 w-10 items-center justify-center rounded text-ink-soft hover:bg-bad-soft hover:text-bad" onClick={() => update({ participants: q.participants.filter((x) => x.id !== p.id) })}>
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
                {open && (
                  <div className="space-y-3 border-t border-line p-3">
                    {CATEGORY_GROUPS.map((g) => (
                      <div key={g} role="group" aria-label={g}>
                        <p className="mb-1.5 text-xs font-semibold text-ink-soft">{g}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {SERVICE_CATEGORIES.filter((c) => c.group === g).map((c) => (
                            <button type="button" key={c.id} className="chip" aria-pressed={p.services.includes(c.id)} onClick={() => toggleService(p, c.id)}>
                              {c.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {needsHair && (
                      <div role="group" aria-label="Largo del pelo">
                        <p className="mb-1.5 text-xs font-semibold text-ink-soft">Largo del pelo (cambia precio y tiempo)</p>
                        <div className="flex flex-wrap gap-1.5">
                          {HAIR_LENGTHS.map((h) => (
                            <button type="button" key={h.id} className="chip" aria-pressed={p.hairLength === h.id} onClick={() => updateP(p.id, { hairLength: h.id })}>
                              {h.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className="link mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
          onClick={() => {
            const p = newParticipant('Invitada', ['makeup_social']);
            update({ participants: [...q.participants, p] });
            setOpenId(p.id);
          }}
        >
          <Plus aria-hidden="true" className="h-4 w-4" /> Agregar persona
        </button>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">¿Qué le falta al lugar?</legend>
        <div className="flex flex-wrap gap-1.5">
          {SPACE_NEEDS.map((s) => (
            <button
              type="button"
              key={s.id}
              className="chip"
              aria-pressed={q.missingSpace.includes(s.id)}
              onClick={() => update({ missingSpace: q.missingSpace.includes(s.id) ? q.missingSpace.filter((x) => x !== s.id) : [...q.missingSpace, s.id] })}
            >
              Sin {s.label.toLowerCase()}
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-ink-soft">Te mostramos solo profesionales que traen lo que falta.</p>
      </fieldset>

      {hasBride && (
        <label className="flex min-h-11 items-start gap-3 rounded-[var(--radius-box)] bg-brand-soft p-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-5 w-5 accent-[var(--color-brand)]" checked={q.wantsTrial} onChange={(e) => update({ wantsTrial: e.target.checked })} />
          <span>
            <strong>Quiero prueba de novia</strong>
            <br />
            <span className="text-ink-soft">Se agenda unas semanas antes; algunas profesionales la exigen.</span>
          </span>
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
