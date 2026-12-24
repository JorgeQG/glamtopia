/** Perfiles para recorrer el sitio de pruebas. Personas ficticias; las crea `supabase/seed_test_accounts.sql`. */
export interface TestProfile {
  id: string;
  who: string;
  role: 'client' | 'pro' | 'admin';
  detail: string;
  /** Ficha de muestra que maneja la cuenta. */
  slug?: string;
}

export const TEST_EMAIL_DOMAIN = 'glamtopia.example';
export const testEmail = (id: string) => `${id}@${TEST_EMAIL_DOMAIN}`;

export const TEST_PROFILES: readonly TestProfile[] = [
  { id: 'valentina', who: 'Valentina Soto', role: 'client', detail: 'Clienta: organiza su matrimonio' },
  { id: 'francisca', who: 'Francisca Lagos', role: 'client', detail: 'Clienta: va a una graduación' },
  { id: 'rodrigo', who: 'Rodrigo Pizarro', role: 'client', detail: 'Cliente: empresa y sesiones de fotos' },
  { id: 'camila', who: 'Camila Rojas', role: 'pro', detail: 'Novias, equipo de 3', slug: 'camila-r' },
  { id: 'javiera', who: 'Javiera Muñoz', role: 'pro', detail: 'Peluquería y ondas', slug: 'javiera-m' },
  { id: 'fernanda', who: 'Fernanda López', role: 'pro', detail: 'Maquillaje para cámara', slug: 'fernanda-l' },
  { id: 'daniela', who: 'Daniela Vera', role: 'pro', detail: 'Uñas', slug: 'daniela-v' },
  { id: 'matias', who: 'Matías Pérez', role: 'pro', detail: 'Barbería', slug: 'matias-p' },
  { id: 'paula', who: 'Paula Contreras', role: 'pro', detail: 'Masajes y spa', slug: 'paula-c' },
  { id: 'antonia', who: 'Antonia González', role: 'pro', detail: 'Postulación en revisión', slug: 'antonia-g' },
  { id: 'equipo', who: 'Equipo de prueba', role: 'admin', detail: 'Verifica, resuelve y paga' },
];
