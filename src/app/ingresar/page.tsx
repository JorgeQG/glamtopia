'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, Button, Container, Field, Loading } from '@/components/ui';
import { createClient } from '@/lib/supabase/client';
import { useStore } from '@/lib/store';

type Mode = 'login' | 'signup';

function SignIn() {
  const sp = useSearchParams();
  const router = useRouter();
  const { state, reload, signOut } = useStore();
  const next = (() => {
    const n = sp.get('next') ?? '/';
    return n.startsWith('/') && !n.startsWith('//') ? n : '/';
  })();
  const [mode, setMode] = useState<Mode>(sp.get('modo') === 'crear' ? 'signup' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(sp.get('error') === 'enlace' ? 'El enlace venció o ya se usó. Ingresa con tu correo y contraseña.' : '');
  const [sent, setSent] = useState(false);

  if (state.signedIn) {
    return (
      <Box className="space-y-3">
        <h1 className="text-2xl font-semibold">Ya ingresaste</h1>
        <p className="text-sm text-ink-soft">Estás como {state.userName || state.email}.</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => router.push(next)}>Continuar</Button>
          <Button variant="outline" onClick={() => void signOut()}>Salir</Button>
        </div>
      </Box>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'signup' && name.trim().split(/\s+/).length < 2) return setError('Escribe tu nombre y apellido.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Escribe un correo válido.');
    if (password.length < 8) return setError('La contraseña necesita al menos 8 caracteres.');
    setBusy(true);
    const sb = createClient();
    if (mode === 'login') {
      const { error: err } = await sb.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (err) return setError(err.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : err.message === 'Email not confirmed' ? 'Confirma tu correo con el enlace que te enviamos.' : err.message);
      await reload();
      router.push(next);
    } else {
      const { data, error: err } = await sb.auth.signUp({
        email,
        password,
        options: { data: { full_name: name.trim() }, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      setBusy(false);
      if (err) return setError(err.message.includes('already registered') ? 'Ese correo ya tiene cuenta. Ingresa con él.' : err.message);
      if (data.session) {
        await reload();
        router.push(next);
      } else setSent(true);
    }
  };

  if (sent) {
    return (
      <Box className="space-y-2">
        <div role="status" className="space-y-2">
        <h1 className="text-2xl font-semibold">Revisa tu correo</h1>
        <p className="text-sm">Te enviamos un enlace a <strong>{email}</strong>. Ábrelo para activar tu cuenta y volver aquí.</p>
        <p className="text-sm text-ink-soft">Si no llega en unos minutos, revisa la carpeta de spam.</p>
        </div>
      </Box>
    );
  }

  return (
    <Box>
      <div className="mb-4 flex gap-1" role="tablist" aria-label="Ingresar o crear cuenta">
        {(['login', 'signup'] as Mode[]).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} className={`min-h-11 flex-1 rounded px-3 font-semibold ${mode === m ? 'bg-brand-soft text-brand-dark' : 'text-ink-soft hover:bg-page'}`} onClick={() => { setMode(m); setError(''); }}>
            {m === 'login' ? 'Ingresar' : 'Crear cuenta'}
          </button>
        ))}
      </div>
      <form noValidate onSubmit={submit} className="space-y-4">
        <h1 className="text-2xl font-semibold">{mode === 'login' ? 'Ingresa a tu cuenta' : 'Crea tu cuenta'}</h1>
        {mode === 'signup' && (
          <Field label="Nombre y apellido" htmlFor="name">
            <input id="name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        )}
        <Field label="Correo" htmlFor="email">
          <input id="email" type="email" className="field" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Contraseña" htmlFor="password" hint={mode === 'signup' ? 'Al menos 8 caracteres.' : undefined}>
          <input id="password" type="password" className="field" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p role="alert" className="rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Un momento…' : mode === 'login' ? 'Ingresar' : 'Crear cuenta'}</Button>
        {mode === 'signup' && (
          <p className="text-xs text-ink-soft">
            Al crear tu cuenta aceptas los <Link href="/terminos" className="link">términos</Link>. Para ofrecer servicios, después postulas en <Link href="/para-profesionales" className="link">Trabaja con nosotras</Link>.
          </p>
        )}
      </form>
    </Box>
  );
}

export default function Page() {
  return (
    <Container className="max-w-md py-8">
      <Suspense fallback={<Loading label="Cargando…" />}>
        <SignIn />
      </Suspense>
    </Container>
  );
}
