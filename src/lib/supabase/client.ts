'use client';

import { createBrowserClient } from '@supabase/ssr';
import { supabaseEnv } from './env';

/** Cliente para componentes de navegador. Usa la sesión del usuario; RLS decide qué ve. */
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
