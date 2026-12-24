/**
 * Genera, a partir de las profesionales de la demo:
 *   supabase/seed_sample_pros.sql     fichas is_sample = true, sin cuenta
 *   supabase/seed_test_accounts.sql   cuentas de prueba que manejan esas fichas (requiere la migración 0006)
 *   npx tsx scripts/sample-pros-sql.ts
 */
import { writeFileSync } from 'node:fs';
import { SEED_PROS } from '../src/lib/data/seed';
import { sampleDetails } from '../src/lib/data/service-samples';
import { TEST_PROFILES, testEmail } from '../src/lib/data/test-accounts';
import type { Pro } from '../src/lib/domain/types';

const s = (v: string) => `'${v.replace(/'/g, "''")}'`;
const arr = (xs: readonly string[]) => `array[${xs.map(s).join(',')}]::text[]`;
const idOf = (p: Pro) => `(select id from pros where slug = ${s(p.slug)})`;

function proRows(p: Pro): string[] {
  const v = idOf(p);
  const out = [
    `insert into pros (profile_id, is_sample, slug, display_name, headline, bio, home_commune, years_experience, specialties, brands,
  verification_status, venue_types, team_size, max_people, min_notice_hours, early_start_surcharge_pct,
  trial_offered, trial_price_clp, trial_required_for_bridal, commission_rate, accepted_terms_at)
values (null, true, ${s(p.slug)}, ${s(p.name + ' (muestra)')}, ${s(p.headline)}, ${s(p.bio)}, ${s(p.homeCommune)}, ${p.yearsExperience}, ${arr(p.specialties)}, ${arr(p.brands)},
  ${s(p.verification)}, array[${p.venueTypes.map(s).join(',')}]::venue_type[], ${p.teamSize}, ${p.maxPeople}, ${p.minNoticeHours}, ${p.earlyStartSurchargePct},
  ${p.trial.offered}, ${p.trial.priceClp}, ${p.trial.requiredForBridal}, ${p.commissionRate}, now())
on conflict (slug) do nothing;`,
  ];
  for (const sv of p.services)
    out.push(`insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values (${v}, ${s(sv.category)}, ${s(sv.name.slice(0, 40))}, ${sv.pricePerPersonClp}, ${sv.minutes}, ${s(sv.includes)}, ${sv.published}) on conflict do nothing;`);
  for (const ph of p.portfolio)
    out.push(`insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select ${v}, ${s(ph.src)}, ${s(ph.caption)}, ${s(ph.category)}, ${ph.approved ? 'now()' : 'null'} where not exists (select 1 from portfolio_photos where pro_id = ${v} and storage_path = ${s(ph.src)});`);
  for (const [commune, fee] of Object.entries(p.coverage))
    out.push(`insert into pro_coverage (pro_id, commune, travel_fee_clp) values (${v}, ${s(commune)}, ${fee}) on conflict do nothing;`);
  for (const [need, price] of Object.entries(p.kit))
    out.push(`insert into pro_kit (pro_id, need, price_clp) values (${v}, ${s(need)}, ${price}) on conflict do nothing;`);
  for (const [wd, h] of Object.entries(p.weeklyHours))
    if (h) out.push(`insert into pro_availability (pro_id, weekday, start_time, end_time) values (${v}, ${wd}, '${String(h[0]).padStart(2, '0')}:00', '${h[1] >= 24 ? '23:59' : String(h[1]).padStart(2, '0') + ':00'}') on conflict do nothing;`);
  return out;
}

const sample = ['-- Profesionales de muestra (ficticias). Generado por scripts/sample-pros-sql.ts.', 'begin;'];
for (const p of SEED_PROS) if (p.verification === 'verified') sample.push(...proRows(p));
sample.push('commit;');
writeFileSync('supabase/seed_sample_pros.sql', sample.join('\n') + '\n');

const acc = [
  `-- Cuentas de prueba (personas ficticias). Generado por scripts/sample-pros-sql.ts.
-- Solo para el sitio de pruebas: incluye una cuenta del equipo. Requiere la migración 0006.
-- 1. Cambia la clave de abajo (12 caracteres o más) y ejecuta todo en el editor SQL.
-- 2. Pon la misma clave en TEST_PERFILES_PASSWORD del servidor.
-- Se puede ejecutar de nuevo: actualiza la clave y no duplica nada.
begin;
select set_config('glamtopia.clave', 'CAMBIA-ESTA-CLAVE', true);
do $$ begin
  if current_setting('glamtopia.clave') = 'CAMBIA-ESTA-CLAVE' or length(current_setting('glamtopia.clave')) < 12 then
    raise exception 'Cambia la clave de prueba antes de ejecutar (12 caracteres o más)';
  end if;
end $$;
select set_config('glamtopia.allow_role_change', 'on', true);
create temp table t_cuentas (email text, full_name text, role app_role, slug text) on commit drop;
insert into t_cuentas values
${TEST_PROFILES.map((t) => `  (${s(testEmail(t.id))}, ${s(t.who)}, ${s(t.role)}, ${t.slug ? s(t.slug) : 'null'})`).join(',\n')};
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
select gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', c.email,
  extensions.crypt(current_setting('glamtopia.clave'), extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', c.full_name), now(), now(), '', '', '', '', '', '', '', ''
from t_cuentas c where not exists (select 1 from auth.users u where u.email = c.email);
update auth.users u set encrypted_password = extensions.crypt(current_setting('glamtopia.clave'), extensions.gen_salt('bf')) from t_cuentas c where u.email = c.email;
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), 'email', now(), now(), now()
from auth.users u join t_cuentas c on c.email = u.email
where not exists (select 1 from auth.identities i where i.user_id = u.id);
update profiles p set role = c.role, full_name = c.full_name from t_cuentas c join auth.users u on u.email = c.email where p.id = u.id;`,
];
for (const p of SEED_PROS) {
  const v = idOf(p);
  acc.push(`\n-- ${p.name}`, ...proRows(p));
  acc.push(`update pros set profile_id = (select u.id from auth.users u join t_cuentas c on c.email = u.email where c.slug = ${s(p.slug)}) where slug = ${s(p.slug)} and is_sample and profile_id is null;`);
  for (const sv of p.services)
    acc.push(`update pro_services set details = ${s(JSON.stringify(sampleDetails(p.slug, sv)))}::jsonb || jsonb_build_object('photoIds', coalesce(
  (select jsonb_agg(id) from (select id from portfolio_photos where pro_id = ${v} order by (category = ${s(sv.category)}) desc, created_at limit 2) f), '[]')) where pro_id = ${v} and category = ${s(sv.category)} and details = '{}';`);
  for (const d of p.documents)
    acc.push(`insert into pro_documents (pro_id, label, storage_path, status) select ${v}, ${s(d.label)}, 'muestra/sin-archivo', ${s(d.status)} where not exists (select 1 from pro_documents where pro_id = ${v} and label = ${s(d.label)});`);
  if (p.bank) acc.push(`insert into pro_bank_accounts (pro_id, holder, bank, account, approved_at) values (${v}, ${s(p.bank.holder)}, ${s(p.bank.bank)}, ${s(p.bank.account)}, now()) on conflict do nothing;`);
}
acc.push('commit;');
writeFileSync('supabase/seed_test_accounts.sql', acc.join('\n') + '\n');
console.log('ok', sample.length, 'y', acc.length, 'líneas');
