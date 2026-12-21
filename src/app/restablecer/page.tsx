'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Button, Container, Field, LinkButton, Loading } from '@/components/ui';
import { createClient } from '@/lib/supabase/client';
import { useStore } from '@/lib/store';

/** Destino del enlace de "olvidé mi contraseña": el enlace ya abrió sesión, aquí se elige la nueva. */
export default function Page() {
  const { state, ready } = useStore();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!ready) return <Loading label="Cargando…" />;

  if (!state.signedIn) {
    return (
      <Container className="max-w-md py-8">
        <Box className="space-y-3">
          <h1 className="text-2xl font-semibold">El enlace ya no sirve</h1>
          <p className="text-sm text-ink-soft">Los enlaces para cambiar la contraseña vencen en una hora y se usan una sola vez. Pide uno nuevo.</p>
          <LinkButton href="/ingresar?modo=recuperar">Pedir otro enlace</LinkButton>
        </Box>
      </Container>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('La contraseña necesita al menos 8 caracteres.');
    if (password !== repeat) return setError('Las dos contraseñas no coinciden.');
    setBusy(true);
    const { error: err } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(err.message.toLowerCase().includes('different from the old') ? 'Elige una contraseña distinta a la anterior.' : err.message);
    router.push('/cuenta?clave=1');
  };

  return (
    <Container className="max-w-md py-8">
      <Box>
        <form noValidate onSubmit={submit} className="space-y-4">
          <h1 className="text-2xl font-semibold">Elige tu contraseña nueva</h1>
          <p className="text-sm text-ink-soft">Para {state.email}.</p>
          <Field label="Contraseña nueva" htmlFor="password" hint="Al menos 8 caracteres.">
            <input id="password" type="password" className="field" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="Repite la contraseña" htmlFor="repeat">
            <input id="repeat" type="password" className="field" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
          </Field>
          {error && <p role="alert" className="rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Guardando…' : 'Guardar contraseña'}</Button>
        </form>
      </Box>
    </Container>
  );
}
