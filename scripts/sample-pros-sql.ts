/**
 * Genera supabase/seed_sample_pros.sql a partir de las profesionales de la demo.
 * Quedan marcadas is_sample = true y sin cuenta: nadie puede entrar como ellas.
 *   npx tsx scripts/sample-pros-sql.ts
 */
import { writeFileSync } from 'node:fs';
import { SEED_PROS } from '../src/lib/data/seed';

const s = (v: string) => `'${v.replace(/'/g, "''")}'`;
const arr = (xs: readonly string[]) => `array[${xs.map(s).join(',')}]::text[]`;
const out: string[] = ['-- Profesionales de muestra (ficticias). Generado por scripts/sample-pros-sql.ts.', 'begin;'];

for (const p of SEED_PROS) {
  if (p.verification !== 'verified') continue;
  const v = `(select id from pros where slug = ${s(p.slug)})`;
  out.push(
    `insert into pros (profile_id, is_sample, slug, display_name, headline, bio, home_commune, years_experience, specialties, brands,
  verification_status, venue_types, team_size, max_people, min_notice_hours, early_start_surcharge_pct,
  trial_offered, trial_price_clp, trial_required_for_bridal, commission_rate, accepted_terms_at)
values (null, true, ${s(p.slug)}, ${s(p.name + ' (muestra)')}, ${s(p.headline)}, ${s(p.bio)}, ${s(p.homeCommune)}, ${p.yearsExperience}, ${arr(p.specialties)}, ${arr(p.brands)},
  'verified', array[${p.venueTypes.map(s).join(',')}]::venue_type[], ${p.teamSize}, ${p.maxPeople}, ${p.minNoticeHours}, ${p.earlyStartSurchargePct},
  ${p.trial.offered}, ${p.trial.priceClp}, ${p.trial.requiredForBridal}, ${p.commissionRate}, now())
on conflict (slug) do nothing;`,
  );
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
}
out.push('commit;');
writeFileSync('supabase/seed_sample_pros.sql', out.join('\n') + '\n');
console.log('ok', out.length, 'líneas');
