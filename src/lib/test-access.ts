import 'server-only';
import { TEST_PROFILES, testEmail, type TestProfile } from './data/test-accounts';

/**
 * Entrar a perfiles de prueba, como en el sitio de pruebas de Eatopía.
 * Las claves viven solo en el servidor: al navegador llega la lista de nombres.
 *
 * En un sitio publicado hay que encenderlo con ENABLE_TEST_MODE=true, y la
 * cuenta del equipo pide además ENABLE_TEST_ADMIN=true, porque ve documentos y
 * cuentas bancarias de quienes postulan.
 */
const local = process.env.NODE_ENV !== 'production';
const enabled = local || process.env.ENABLE_TEST_MODE === 'true';
const adminEnabled = local || process.env.ENABLE_TEST_ADMIN === 'true';

interface Account {
  profile: TestProfile;
  email: string;
  password: string;
}

/** Las tres cuentas anteriores, mientras no exista TEST_PERFILES_PASSWORD. */
const BASIC: [TestProfile, string | undefined, string | undefined][] = [
  [{ id: 'cliente', who: 'Clienta de prueba', role: 'client', detail: 'Busca, arma su evento y reserva' }, process.env.TEST_CLIENTE_EMAIL, process.env.TEST_CLIENTE_PASSWORD],
  [{ id: 'pro', who: 'Profesional de prueba', role: 'pro', detail: 'Servicios, mapa, agenda y pagos' }, process.env.TEST_PRO_EMAIL, process.env.TEST_PRO_PASSWORD],
  [{ id: 'equipo', who: 'Equipo de prueba', role: 'admin', detail: 'Verifica, resuelve y paga' }, process.env.TEST_EQUIPO_EMAIL, process.env.TEST_EQUIPO_PASSWORD],
];

function accounts(): Account[] {
  if (!enabled) return [];
  const shared = process.env.TEST_PERFILES_PASSWORD;
  const all: Account[] = shared
    ? TEST_PROFILES.map((profile) => ({ profile, email: testEmail(profile.id), password: shared }))
    : BASIC.flatMap(([profile, email, password]) => (email && password ? [{ profile, email, password }] : []));
  return all.filter((a) => a.profile.role !== 'admin' || adminEnabled);
}

export const testProfiles = (): TestProfile[] => accounts().map((a) => a.profile);
export const testAccount = (id: string): Account | undefined => accounts().find((a) => a.profile.id === id);
