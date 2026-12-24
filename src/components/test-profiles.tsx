'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { enterTestProfile } from '@/app/ingresar/actions';
import type { TestProfile } from '@/lib/data/test-accounts';
import { useStore } from '@/lib/store';
import { Avatar } from './ui';

const GROUPS = [
  { role: 'client', label: 'Clientas y clientes', home: '/' },
  { role: 'pro', label: 'Profesionales', home: '/panel' },
  { role: 'admin', label: 'Equipo', home: '/admin' },
] as const;

/** Lista de perfiles de prueba: un toque cierra la sesión actual y entra al elegido. */
export function TestProfileList({ profiles, onEntered }: { profiles: TestProfile[]; onEntered?: () => void }) {
  const { reload } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const enter = async (p: TestProfile, home: string) => {
    setBusy(p.id);
    setError('');
    const err = await enterTestProfile(p.id).catch(() => 'No pudimos conectar. Revisa tu internet e intenta de nuevo.');
    if (err) {
      setBusy(null);
      return setError(err);
    }
    await reload();
    setBusy(null);
    router.push(home);
    onEntered?.();
  };
  return (
    <div className="space-y-4">
      {error && <p role="alert" className="rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">{error}</p>}
      {GROUPS.map((g) => {
        const list = profiles.filter((p) => p.role === g.role);
        if (!list.length) return null;
        return (
          <section key={g.role}>
            <h3 className="mb-1 text-sm font-semibold">{g.label}</h3>
            <ul className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              {list.map((p) => (
                <li key={p.id}>
                  <button type="button" disabled={busy !== null} onClick={() => void enter(p, g.home)} className="flex min-h-14 w-full items-center gap-3 rounded-[var(--radius-box)] px-2 py-1.5 text-left hover:bg-brand-soft active:bg-[#f6d6e4] disabled:opacity-50">
                    <Avatar name={p.who} size={36} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{p.who}</span>
                      <span className="block text-xs text-ink-soft">{busy === p.id ? 'Entrando…' : p.detail}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** Botón de la barra de pruebas que abre la lista desde cualquier página. */
export function TestProfileSwitch({ profiles }: { profiles: TestProfile[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  if (!profiles.length) return null;
  return (
    <>
      <button type="button" className="min-h-8 rounded bg-white px-2.5 font-semibold text-ink hover:bg-brand-soft" onClick={() => dialog.current?.showModal()}>
        Cambiar de perfil
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="test-profiles"
        className="m-auto max-h-[85dvh] w-[min(620px,calc(100vw-1.5rem))] overflow-y-auto rounded-[var(--radius-box)] bg-white p-4 text-base text-ink backdrop:bg-black/50 sm:p-6"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 id="test-profiles" className="text-xl font-semibold">Entrar a un perfil de prueba</h2>
            <p className="text-sm text-ink-soft">Son personas ficticias. Lo que cambies aquí queda guardado para todos los que prueban.</p>
          </div>
          <button type="button" aria-label="Cerrar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded hover:bg-page" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <TestProfileList profiles={profiles} onEntered={() => dialog.current?.close()} />
      </dialog>
    </>
  );
}
