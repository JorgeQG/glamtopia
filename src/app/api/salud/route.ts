import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** Comprueba la conexión con Supabase leyendo una tabla pública (recintos). */
export async function GET() {
  try {
    const supabase = await createClient();
    const { count, error } = await supabase.from('venues').select('*', { count: 'exact', head: true });
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 502 });
    return NextResponse.json({ ok: true, recintos: count });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}
