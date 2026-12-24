'use server';

import { createClient } from '@/lib/supabase/server';
import { testAccount } from '@/lib/test-access';

/** Abre la sesión de un perfil de prueba. Devuelve el error, o null si entró. */
export async function enterTestProfile(id: string): Promise<string | null> {
  const account = testAccount(String(id));
  if (!account) return 'Ese perfil de prueba no está disponible.';
  const sb = await createClient();
  const { error } = await sb.auth.signInWithPassword({ email: account.email, password: account.password });
  if (!error) return null;
  return error.message === 'Invalid login credentials' ? `La cuenta de ${account.profile.who} no existe todavía o su clave cambió.` : 'No pudimos entrar a ese perfil. Intenta de nuevo.';
}
