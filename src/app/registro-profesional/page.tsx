'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Button, Container, Crumbs, Field, Loading, Photo } from '@/components/ui';
import { SignInFirst } from '@/components/sign-in-first';
import { CATEGORY_GROUPS, COMMUNES, SERVICE_CATEGORIES, VENUE_TYPES, type Commune, type ServiceCategoryId, type VenueType } from '@/lib/domain/catalog';
import { MAX_COMMISSION, MIN_COMMISSION } from '@/lib/domain/pricing';
import type { Pro } from '@/lib/domain/types';
import { useStore } from '@/lib/store';

const STEPS = ['Tus datos', 'Qué haces', 'Dónde y cuándo', 'Portafolio y documentos', 'Pagos y condiciones'] as const;
const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DOCS = ['Cédula de identidad', 'Certificado de antecedentes', 'Certificado de estudios o carta de experiencia'] as const;

export default function Register() {
  const { state, ready, registerPro } = useStore();
  const [sending, setSending] = useState(false);
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [d, setD] = useState({
    name: '',
    phone: '',
    homeCommune: 'Santiago' as Commune,
    years: 1,
    headline: '',
    services: {} as Partial<Record<ServiceCategoryId, { price: number; minutes: number }>>,
    venueTypes: ['home'] as VenueType[],
    teamSize: 1,
    communes: [] as Commune[],
    days: [1, 2, 3, 4, 5, 6] as number[],
    from: 8,
    to: 20,
    photos: [] as File[],
    docs: {} as Record<string, File>,
    hygiene: '',
    bank: '',
    account: '',
    commission: 20,
    accepted: false,
  });
  const up = (p: Partial<typeof d>) => setD((x) => ({ ...x, ...p }));
  useEffect(() => {
    if (state.userName) setD((x) => (x.name ? x : { ...x, name: state.userName }));
  }, [state.userName]);
  const previews = useMemo(() => d.photos.map((f) => URL.createObjectURL(f)), [d.photos]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const check = (): string[] => {
    const e: string[] = [];
    if (step === 0) {
      if (d.name.trim().split(/\s+/).length < 2) e.push('Escribe tu nombre y apellido.');
      if (!/^\+?[\d\s]{8,}$/.test(d.phone)) e.push('Escribe un teléfono válido.');
      if (d.headline.trim().length < 10) e.push('Escribe una frase que te describa (al menos 10 caracteres).');
    }
    if (step === 1) {
      if (!Object.keys(d.services).length) e.push('Elige al menos un servicio.');
      if (Object.values(d.services).some((s) => !s || s.price < 5000)) e.push('Cada servicio necesita un precio de al menos $5.000.');
      if (!d.venueTypes.length) e.push('Elige al menos un tipo de lugar.');
    }
    if (step === 2) {
      if (!d.communes.length) e.push('Elige al menos una comuna.');
      if (!d.days.length) e.push('Elige al menos un día de trabajo.');
      if (d.to <= d.from) e.push('La hora de término tiene que ser después de la de inicio.');
    }
    if (step === 3) {
      if (d.photos.length < 3) e.push('Sube al menos 3 fotos de tu trabajo.');
      if (d.photos.some((f) => f.size > 10 * 1024 * 1024)) e.push('Cada foto puede pesar hasta 10 MB.');
      if (DOCS.some((doc) => !d.docs[doc])) e.push('Adjunta los tres documentos.');
      if (d.hygiene.trim().length < 20) e.push('Cuéntanos cómo limpias y esterilizas tu kit (al menos 20 caracteres).');
    }
    if (step === 4) {
      if (d.bank.trim().length < 3 || d.account.trim().length < 5) e.push('Completa banco y número de cuenta.');
      if (!d.accepted) e.push('Acepta las condiciones para profesionales.');
    }
    return e;
  };

  const next = async () => {
    const e = check();
    setErrors(e);
    if (e.length) return;
    if (step < STEPS.length - 1) return setStep(step + 1);
    const id = `pro-${Date.now()}`;
    const pro: Pro = {
      id,
      slug: d.name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''),
      name: d.name.trim(),
      headline: d.headline.trim(),
      bio: '',
      homeCommune: d.homeCommune,
      yearsExperience: d.years,
      specialties: [],
      brands: [],
      verification: 'in_review',
      documents: DOCS.map((label, i) => ({ id: `d${i}`, label, status: 'pending' as const })),
      services: Object.entries(d.services).map(([cat, v], i) => ({
        id: `s${i}`,
        category: cat as ServiceCategoryId,
        name: SERVICE_CATEGORIES.find((c) => c.id === cat)!.label,
        pricePerPersonClp: v!.price,
        minutes: v!.minutes,
        includes: '',
        published: true,
      })),
      portfolio: [],
      coverage: Object.fromEntries(d.communes.map((c) => [c, 0])),
      venueTypes: d.venueTypes,
      teamSize: d.teamSize,
      maxPeople: d.teamSize * 4,
      kit: { outlets: 0 },
      weeklyHours: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((w) => [w, d.days.includes(w) ? [d.from, d.to] : null])) as Pro['weeklyHours'],
      minNoticeHours: 48,
      earlyStartSurchargePct: 0,
      trial: { offered: false, priceClp: 0, requiredForBridal: false },
      commissionRate: d.commission,
      rating: null,
      reviewCount: 0,
      penalties: [],
      suspended: false,
      phone: d.phone,
      blockedDates: [],
      bank: { holder: d.name.trim(), bank: d.bank.trim(), account: d.account.trim(), status: 'pending' },
      acceptedTermsAt: new Date().toISOString().slice(0, 10),
    };
    setSending(true);
    const ok = await registerPro(pro, d.photos, DOCS.map((label) => ({ label, file: d.docs[label]! })), d.hygiene.trim());
    setSending(false);
    if (ok) router.push('/panel?postulacion=1');
  };

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  if (!ready) return <Loading label="Cargando…" />;
  if (!state.signedIn) return <SignInFirst next="/registro-profesional" title="Crea tu cuenta para postular" />;
  if (state.role === 'pro' && state.currentProId)
    return (
      <Container className="py-10">
        <Box className="space-y-3 text-center">
          <p className="text-lg font-semibold">Ya tienes una ficha de profesional</p>
          <Button onClick={() => router.push('/panel')}>Ir a mi panel</Button>
        </Box>
      </Container>
    );

  return (
    <Container className="max-w-3xl pb-6">
      <Crumbs items={[{ label: 'Trabaja con nosotras', href: '/para-profesionales' }, { label: 'Postular' }]} />
      <ol className="mb-4 flex gap-1 overflow-x-auto text-sm" aria-label="Pasos de la postulación">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? 'step' : undefined} className={`flex shrink-0 items-center gap-1.5 rounded px-2 py-1 ${i === step ? 'bg-white font-semibold' : i < step ? 'text-ok' : 'text-ink-soft'}`}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full border text-xs">{i < step ? '✓' : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
      <Box>
        <form
          noValidate
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
        >
          <h1 className="text-2xl font-semibold">{STEPS[step]}</h1>

          {step === 0 && (
            <>
              <Field label="Nombre y apellido" htmlFor="name" hint="Es tu nombre público: las clientas verán tu nombre y la inicial del apellido.">
                <input id="name" className="field" autoComplete="name" value={d.name} onChange={(e) => up({ name: e.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Teléfono" htmlFor="phone" hint="Solo lo usa el equipo; nunca se muestra.">
                  <input id="phone" className="field" type="tel" autoComplete="tel" inputMode="tel" value={d.phone} onChange={(e) => up({ phone: e.target.value })} placeholder="+56 9 …" />
                </Field>
                <Field label="Comuna donde vives" htmlFor="home">
                  <select id="home" className="field" value={d.homeCommune} onChange={(e) => up({ homeCommune: e.target.value as Commune })}>
                    {COMMUNES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Años de experiencia" htmlFor="years">
                <input id="years" className="field !w-32" type="number" min={0} max={60} value={d.years} onChange={(e) => up({ years: Number(e.target.value) })} />
              </Field>
              <Field label="Una frase que te describa" htmlFor="headline" hint="Aparece bajo tu nombre. Por ejemplo: “Novias naturales y peinados que duran toda la fiesta”.">
                <input id="headline" className="field" maxLength={60} value={d.headline} onChange={(e) => up({ headline: e.target.value })} />
              </Field>
            </>
          )}

          {step === 1 && (
            <>
              {CATEGORY_GROUPS.map((g) => (
                <fieldset key={g}>
                  <legend className="mb-2 text-sm font-semibold">{g}</legend>
                  <ul className="space-y-2">
                    {SERVICE_CATEGORIES.filter((c) => c.group === g).map((c) => {
                      const v = d.services[c.id];
                      return (
                        <li key={c.id} className="flex flex-wrap items-center gap-3">
                          <label className="flex min-h-11 min-w-48 items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              className="h-5 w-5 accent-[var(--color-brand)]"
                              checked={!!v}
                              onChange={(e) => {
                                const s = { ...d.services };
                                if (e.target.checked) s[c.id] = { price: 30000, minutes: c.baseMinutes };
                                else delete s[c.id];
                                up({ services: s });
                              }}
                            />
                            {c.label}
                          </label>
                          {v && (
                            <>
                              <label className="flex items-center gap-1 text-sm">
                                $
                                <input aria-label={`Precio por persona de ${c.label}`} className="field !w-28" inputMode="numeric" value={v.price} onChange={(e) => up({ services: { ...d.services, [c.id]: { ...v, price: Number(e.target.value.replace(/\D/g, '')) || 0 } } })} />
                              </label>
                              <label className="flex items-center gap-1 text-sm">
                                <input aria-label={`Minutos por persona de ${c.label}`} className="field !w-20" inputMode="numeric" value={v.minutes} onChange={(e) => up({ services: { ...d.services, [c.id]: { ...v, minutes: Number(e.target.value.replace(/\D/g, '')) || 0 } } })} />
                                min
                              </label>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </fieldset>
              ))}
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Dónde atiendes</legend>
                <div className="flex flex-wrap gap-1.5">
                  {VENUE_TYPES.map((v) => (
                    <button type="button" key={v.id} className="chip" aria-pressed={d.venueTypes.includes(v.id)} onClick={() => up({ venueTypes: toggle(d.venueTypes, v.id) })}>
                      {v.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <Field label="Personas en tu equipo, contándote a ti" htmlFor="team" hint="Trabajan en paralelo: con 3 atiendes cortejos grandes a tiempo.">
                <input id="team" className="field !w-24" type="number" min={1} max={6} value={d.teamSize} onChange={(e) => up({ teamSize: Math.max(1, Number(e.target.value)) })} />
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Comunas donde atiendes</legend>
                <div className="flex flex-wrap gap-1.5">
                  {COMMUNES.map((c) => (
                    <button type="button" key={c} className="chip" aria-pressed={d.communes.includes(c)} onClick={() => up({ communes: toggle(d.communes, c) })}>
                      {c}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-xs text-ink-soft">El cobro de traslado por comuna lo defines después en tu panel.</p>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Días de trabajo</legend>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((day, w) => (
                    <button type="button" key={day} className="chip" aria-pressed={d.days.includes(w)} onClick={() => up({ days: toggle(d.days, w) })}>
                      {day}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="flex gap-4">
                <Field label="Desde las" htmlFor="from">
                  <input id="from" className="field !w-24" type="number" min={0} max={23} value={d.from} onChange={(e) => up({ from: Number(e.target.value) })} />
                </Field>
                <Field label="Hasta las" htmlFor="to">
                  <input id="to" className="field !w-24" type="number" min={1} max={24} value={d.to} onChange={(e) => up({ to: Number(e.target.value) })} />
                </Field>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <fieldset>
                <legend className="mb-1 text-sm font-semibold">Fotos de tu trabajo (mínimo 3)</legend>
                <p className="mb-2 text-xs text-ink-soft">Fotos tuyas, de trabajos reales. El equipo revisa que sean tu trabajo y que quienes aparecen dieron permiso. Hasta 10 MB cada una.</p>
                <input
                  id="photos"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  aria-label="Subir fotos de tu trabajo"
                  className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded file:border-0 file:bg-brand-soft file:px-4 file:font-semibold file:text-brand-dark"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    up({ photos: [...d.photos, ...files].slice(0, 12) });
                    e.target.value = '';
                  }}
                />
                {d.photos.length > 0 && (
                  <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {d.photos.map((f, i) => (
                      <li key={`${f.name}-${i}`} className="relative">
                        <Photo src={previews[i] ?? ''} alt={f.name} ratio="1 / 1" label={false} />
                        <button type="button" aria-label={`Quitar ${f.name}`} className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-sm font-bold hover:text-bad" onClick={() => up({ photos: d.photos.filter((_, j) => j !== i) })}>
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-1 text-xs text-ink-soft">{d.photos.length} {d.photos.length === 1 ? 'foto' : 'fotos'}</p>
              </fieldset>
              <fieldset className="space-y-3">
                <legend className="mb-1 text-sm font-semibold">Documentos</legend>
                {DOCS.map((doc) => (
                  <Field key={doc} label={doc} htmlFor={doc} hint={d.docs[doc] ? `Elegiste: ${d.docs[doc]!.name}` : 'Foto o PDF, hasta 10 MB. Solo lo ve el equipo.'}>
                    <input id={doc} type="file" accept="image/*,application/pdf" className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded file:border-0 file:bg-brand-soft file:px-4 file:font-semibold file:text-brand-dark" onChange={(e) => { const f = e.target.files?.[0]; if (f) up({ docs: { ...d.docs, [doc]: f } }); }} />
                  </Field>
                ))}
              </fieldset>
              <Field label="Cómo limpias y esterilizas tu kit" htmlFor="hyg" hint="Brochas, pinzas, limas. El equipo lo revisa.">
                <textarea id="hyg" className="field" rows={3} value={d.hygiene} onChange={(e) => up({ hygiene: e.target.value })} />
              </Field>
            </>
          )}

          {step === 4 && (
            <>
              <p className="text-sm text-ink-soft">Te pagamos por transferencia los martes y viernes, por los servicios ya realizados. La cuenta tiene que estar a tu nombre ({d.name || 'tu nombre'}).</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Banco" htmlFor="bank">
                  <input id="bank" className="field" value={d.bank} onChange={(e) => up({ bank: e.target.value })} />
                </Field>
                <Field label="Número de cuenta" htmlFor="acc">
                  <input id="acc" className="field" inputMode="numeric" value={d.account} onChange={(e) => up({ account: e.target.value })} />
                </Field>
              </div>
              <Field label={`Tu comisión: ${d.commission}% del valor sin IVA`} htmlFor="com" hint="Entre 15% y 30%. A mayor comisión, mejor posición en la búsqueda; tu calificación pesa más (65%). La cambias cuando quieras.">
                <input id="com" type="range" min={MIN_COMMISSION} max={MAX_COMMISSION} value={d.commission} onChange={(e) => up({ commission: Number(e.target.value) })} className="h-11 w-full accent-[var(--color-brand)]" />
              </Field>
              <label className="flex gap-3 text-sm">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-brand)]" checked={d.accepted} onChange={(e) => up({ accepted: e.target.checked })} />
                <span>Acepto las condiciones para profesionales: confirmo cada reserva pagada antes del final del día siguiente, rechazar o no responder tiene penalización según mi reputación, y trabajo por mi cuenta, sin exclusividad.</span>
              </label>
            </>
          )}

          {errors.length > 0 && (
            <ul role="alert" className="list-inside list-disc rounded-[var(--radius-box)] bg-bad-soft p-3 text-sm text-bad">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
          <div className="flex justify-between gap-2">
            <Button type="button" variant="outline" disabled={step === 0} onClick={() => { setErrors([]); setStep(step - 1); }}>
              Atrás
            </Button>
            <Button type="submit" disabled={sending}>{sending ? 'Subiendo fotos y documentos…' : step === STEPS.length - 1 ? 'Enviar postulación' : 'Continuar'}</Button>
          </div>
        </form>
      </Box>
    </Container>
  );
}
