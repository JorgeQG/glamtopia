'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, Button, Container, Field, Loading } from '@/components/ui';
import { createClient } from '@/lib/supabase/client';
import type { TestProfile } from '@/lib/data/test-accounts';
import { TestProfileList } from '@/components/test-profiles';
import { useStore } from '@/lib/store';

type Mode = 'login' | 'signup' | 'reset';

/** Supabase responde en inglés; estos son los casos que una persona puede encontrar. */
function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('rate limit') || m.includes('security purposes') || m.includes('too many')) return 'Enviamos varios correos en poco rato. Espera unos minutos y vuelve a intentarlo.';
  if (m === 'invalid login credentials') return 'Correo o contraseña incorrectos.';
  if (m === 'email not confirmed') return 'Todavía no confirmas tu correo. Abre el enlace que te enviamos o pide uno nuevo abajo.';
  if (m.includes('already registered')) return 'Ese correo ya tiene cuenta. Ingresa con él.';
  return message;
}

function SignIn({ profiles }: { profiles: TestProfile[] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const { state, reload, signOut } = useStore();
  const next = (() => {
    const n = sp.get('next') ?? '/';
    return n.startsWith('/') && !n.startsWith('//') ? n : '/';
  })();
  const [mode, setMode] = useState<Mode>(sp.get('modo') === 'crear' ? 'signup' : sp.get('modo') === 'recuperar' ? 'reset' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(sp.get('error') === 'enlace' ? 'El enlace venció o ya se usó. Ingresa con tu correo y contraseña.' : '');
  const [sent, setSent] = useState<null | 'signup' | 'reset'>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [notice, setNotice] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const callback = (to: string) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(to)}`;

  const resend = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    const sb = createClient();
    const { error: err } = sent === 'reset'
      ? await sb.auth.resetPasswordForEmail(email, { redirectTo: callback('/restablecer') })
      : await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: callback(next) } });
    setBusy(false);
    if (err) return setError(friendly(err.message));
    setNotice('Listo, te enviamos otro correo.');
    setCooldown(60);
  };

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
    setUnconfirmed(false);
    if (mode === 'signup' && name.trim().split(/\s+/).length < 2) return setError('Escribe tu nombre y apellido.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Escribe un correo válido.');
    if (mode === 'reset') {
      setBusy(true);
      const { error: err } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: callback('/restablecer') });
      setBusy(false);
      if (err) return setError(friendly(err.message));
      setCooldown(60);
      return setSent('reset');
    }
    if (password.length < 8) return setError('La contraseña necesita al menos 8 caracteres.');
    setBusy(true);
    const sb = createClient();
    if (mode === 'login') {
      const { error: err } = await sb.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (err) {
        setUnconfirmed(err.message === 'Email not confirmed');
        return setError(friendly(err.message));
      }
      await reload();
      router.push(next);
    } else {
      const { data, error: err } = await sb.auth.signUp({
        email,
        password,
        options: { data: { full_name: name.trim() }, emailRedirectTo: callback(next) },
      });
      setBusy(false);
      if (err) return setError(friendly(err.message));
      if (data.session) {
        await reload();
        router.push(next);
      } else {
        setCooldown(60);
        setSent('signup');
      }
    }
  };

  if (sent) {
    return (
      <Box className="space-y-4">
        <div role="status" className="space-y-2">
          <h1 className="text-2xl font-semibold">Revisa tu correo</h1>
          <p className="text-sm">
            Te enviamos un enlace a <strong>{email}</strong>. {sent === 'reset' ? 'Ábrelo para elegir una contraseña nueva.' : 'Ábrelo para activar tu cuenta y volver aquí.'}
          </p>
          <p className="text-sm text-ink-soft">Puede tardar unos minutos. Si no aparece, busca en spam o promociones. El enlace sirve una sola vez.</p>
        </div>
        {error && <p role="alert" className="rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">{error}</p>}
        {notice && <p role="status" className="rounded-[var(--radius-box)] bg-ok-soft p-3 text-sm text-ok">{notice}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy || cooldown > 0} onClick={() => void resend()}>
            {cooldown > 0 ? `Reenviar en ${cooldown} s` : busy ? 'Enviando…' : 'Reenviar correo'}
          </Button>
          <Button variant="secondary" onClick={() => { setSent(null); setError(''); setNotice(''); }}>
            Usar otro correo
          </Button>
        </div>
      </Box>
    );
  }

  return (
    <>
    <Box>
      {mode === 'reset' ? (
        <form noValidate onSubmit={submit} className="space-y-4">
          <h1 className="text-2xl font-semibold">Recupera tu contraseña</h1>
          <p className="text-sm text-ink-soft">Escribe el correo de tu cuenta y te enviamos un enlace para elegir una contraseña nueva.</p>
          <Field label="Correo" htmlFor="email">
            <input id="email" type="email" className="field" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {error && <p role="alert" className="rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Enviando…' : 'Enviar enlace'}</Button>
          <button type="button" className="link min-h-11 text-sm" onClick={() => { setMode('login'); setError(''); }}>
            Volver a ingresar
          </button>
        </form>
      ) : (
      <>
      <div className="mb-4 flex gap-1" role="tablist" aria-label="Ingresar o crear cuenta">
        {(['login', 'signup'] as const).map((m) => (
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
        {unconfirmed && (
          <Button type="button" variant="outline" className="w-full" disabled={busy || cooldown > 0} onClick={() => { setSent('signup'); void resend(); }}>
            Enviarme otro enlace de confirmación
          </Button>
        )}
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Un momento…' : mode === 'login' ? 'Ingresar' : 'Crear cuenta'}</Button>
        {mode === 'login' && (
          <button type="button" className="link min-h-11 text-sm" onClick={() => { setMode('reset'); setError(''); setUnconfirmed(false); }}>
            ¿Olvidaste tu contraseña?
          </button>
        )}
        {mode === 'signup' && (
          <p className="text-xs text-ink-soft">
            Al crear tu cuenta aceptas los <Link href="/terminos" className="link">términos</Link>. Para ofrecer servicios, después postulas en <Link href="/para-profesionales" className="link">Trabaja con nosotras</Link>.
          </p>
        )}
      </form>
      </>
      )}
    </Box>
    {profiles.length > 0 && (
      <Box as="section" className="mt-4">
        <h2 className="text-lg font-semibold">Perfiles de prueba</h2>
        <p className="mb-3 text-sm text-ink-soft">Entra con un toque, sin contraseña, y recorre el sitio como cada persona.</p>
        <TestProfileList profiles={profiles} />
      </Box>
    )}
    </>
  );
}

export function SignInPage({ profiles }: { profiles: TestProfile[] }) {
  return (
    <Container className="max-w-xl py-8">
      <Suspense fallback={<Loading label="Cargando…" />}>
        <SignIn profiles={profiles} />
      </Suspense>
    </Container>
  );
}
