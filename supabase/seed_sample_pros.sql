-- Profesionales de muestra (ficticias). Generado por scripts/sample-pros-sql.ts.
begin;
insert into pros (profile_id, is_sample, slug, display_name, headline, bio, home_commune, years_experience, specialties, brands,
  verification_status, venue_types, team_size, max_people, min_notice_hours, early_start_surcharge_pct,
  trial_offered, trial_price_clp, trial_required_for_bridal, commission_rate, accepted_terms_at)
values (null, true, 'camila-r', 'Camila Rojas (muestra)', 'Novias naturales y luminosas', 'Maquilladora y peinadora con 9 años en matrimonios. Trabajo con un equipo de dos asistentes para cortejos grandes. Mi foco: piel que se ve piel, que dura hasta el último baile.', 'Providencia', 9, array['Novias','Pieles maduras','Eventos masivos']::text[], array['MAC','Charlotte Tilbury','Kryolan','GHD']::text[],
  'verified', array['home','hotel','event_center']::venue_type[], 3, 12, 72, 20,
  true, 60000, true, 22, now())
on conflict (slug) do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'camila-r'), 'makeup_bridal', 'Maquillaje de novia', 85000, 80, 'Pestañas, fijación de larga duración y kit de retoque', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'camila-r'), 'hair_bridal', 'Peinado de novia', 75000, 75, 'Colocación de velo y accesorios', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'camila-r'), 'makeup_social', 'Maquillaje social', 38000, 50, 'Pestañas en tira', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'camila-r'), 'hair_styling', 'Peinado de fiesta', 32000, 45, 'Ondas, semirecogido o recogido', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'camila-r'), 'hair_kids', 'Peinado de niña', 15000, 25, 'Trenzas o recogido con flores', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'camila-r'), 'lashes', 'Pestañas pelo a pelo', 12000, 20, 'Racimos individuales', true) on conflict do nothing;
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'camila-r'), '/muestras/novia-maquillaje.jpg', 'Novia en viñedo, luz de tarde', 'makeup_bridal', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'camila-r') and storage_path = '/muestras/novia-maquillaje.jpg');
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'camila-r'), '/muestras/novia-peinado.jpg', 'Recogido bajo con velo catedral', 'hair_bridal', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'camila-r') and storage_path = '/muestras/novia-peinado.jpg');
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'camila-r'), '/muestras/cortejo.jpg', 'Damas de honor en el hotel', 'makeup_social', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'camila-r') and storage_path = '/muestras/cortejo.jpg');
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'camila-r'), '/muestras/piel-madura.jpg', 'Piel madura, acabado satinado', 'makeup_social', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'camila-r') and storage_path = '/muestras/piel-madura.jpg');
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'camila-r'), '/muestras/peinado-nina.jpg', 'Corona de trenzas con flores', 'hair_kids', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'camila-r') and storage_path = '/muestras/peinado-nina.jpg');
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'camila-r'), 'Providencia', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'camila-r'), 'Las Condes', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'camila-r'), 'Vitacura', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'camila-r'), 'Lo Barnechea', 10000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'camila-r'), 'Ñuñoa', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'camila-r'), 'Santiago', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'camila-r'), 'Colina', 20000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'camila-r'), 'Pirque', 25000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'camila-r'), 'Calera de Tango', 25000) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'camila-r'), 'natural_light', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'camila-r'), 'chair', 5000) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'camila-r'), 'table', 8000) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'camila-r'), 'outlets', 0) on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'camila-r'), 0, '05:00', '22:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'camila-r'), 2, '05:00', '22:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'camila-r'), 3, '05:00', '22:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'camila-r'), 4, '05:00', '22:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'camila-r'), 5, '05:00', '22:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'camila-r'), 6, '05:00', '22:00') on conflict do nothing;
insert into pros (profile_id, is_sample, slug, display_name, headline, bio, home_commune, years_experience, specialties, brands,
  verification_status, venue_types, team_size, max_people, min_notice_hours, early_start_surcharge_pct,
  trial_offered, trial_price_clp, trial_required_for_bridal, commission_rate, accepted_terms_at)
values (null, true, 'javiera-m', 'Javiera Muñoz (muestra)', 'Peinados y ondas para eventos', 'Peluquera estilista. Especialista en pelo rizado y afro, brushing y peinados de fiesta. Llevo lavacabezas portátil.', 'Ñuñoa', 6, array['Pelo afro y rizado','Eventos masivos']::text[], array['Kérastase','Dyson','Olaplex']::text[],
  'verified', array['home','hotel','event_center','office']::venue_type[], 2, 10, 24, 15,
  true, 0, false, 18, now())
on conflict (slug) do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'javiera-m'), 'hair_styling', 'Peinado de fiesta', 28000, 45, 'Protector térmico y fijación', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'javiera-m'), 'hair_blowout', 'Brushing u ondas', 22000, 40, 'Lavado opcional', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'javiera-m'), 'hair_bridal', 'Peinado de novia', 65000, 75, 'Prueba incluida en el precio', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'javiera-m'), 'hair_cut', 'Corte', 20000, 40, 'Lavado y secado', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'javiera-m'), 'hair_kids', 'Peinado infantil', 12000, 25, 'Trenzas', true) on conflict do nothing;
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'javiera-m'), '/muestras/rizos.jpg', 'Rizos definidos para graduación', 'hair_styling', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'javiera-m') and storage_path = '/muestras/rizos.jpg');
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'javiera-m'), '/muestras/ondas.jpg', 'Ondas Hollywood', 'hair_blowout', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'javiera-m') and storage_path = '/muestras/ondas.jpg');
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'javiera-m'), '/muestras/novia-peinado.jpg', 'Recogido de novia con velo', 'hair_bridal', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'javiera-m') and storage_path = '/muestras/novia-peinado.jpg');
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'javiera-m'), 'Ñuñoa', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'javiera-m'), 'Providencia', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'javiera-m'), 'Santiago', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'javiera-m'), 'Macul', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'javiera-m'), 'La Reina', 3000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'javiera-m'), 'Peñalolén', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'javiera-m'), 'La Florida', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'javiera-m'), 'Las Condes', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'javiera-m'), 'Maipú', 8000) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'javiera-m'), 'sink', 10000) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'javiera-m'), 'outlets', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'javiera-m'), 'chair', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'javiera-m'), 'natural_light', 0) on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'javiera-m'), 0, '07:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'javiera-m'), 1, '07:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'javiera-m'), 2, '07:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'javiera-m'), 3, '07:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'javiera-m'), 4, '07:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'javiera-m'), 5, '07:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'javiera-m'), 6, '07:00', '21:00') on conflict do nothing;
insert into pros (profile_id, is_sample, slug, display_name, headline, bio, home_commune, years_experience, specialties, brands,
  verification_status, venue_types, team_size, max_people, min_notice_hours, early_start_surcharge_pct,
  trial_offered, trial_price_clp, trial_required_for_bridal, commission_rate, accepted_terms_at)
values (null, true, 'fernanda-l', 'Fernanda López (muestra)', 'Maquillaje editorial y para cámara', 'Maquilladora de moda, TV y publicidad. Maquillaje HD para fotos y video, también para matrimonios con fotografía profesional.', 'Vitacura', 12, array['Editorial / moda','Bilingüe','Piel sensible']::text[], array['Dior','NARS','Make Up For Ever']::text[],
  'verified', array['hotel','event_center','office','home']::venue_type[], 2, 8, 48, 25,
  true, 70000, true, 27, now())
on conflict (slug) do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'fernanda-l'), 'makeup_social', 'Maquillaje HD', 55000, 55, 'Pestañas y fijación para cámara', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'fernanda-l'), 'makeup_bridal', 'Novia HD', 120000, 90, 'Prueba incluida, retoque en la ceremonia', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'fernanda-l'), 'makeup_men', 'Grooming para cámara', 25000, 25, 'Matificado y cejas', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'fernanda-l'), 'makeup_fx', 'Maquillaje artístico', 90000, 90, 'Diseño previo', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'fernanda-l'), 'brows', 'Perfilado de cejas', 15000, 20, 'Pinza y gel', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'fernanda-l'), 'hair_styling', 'Peinado (con su peinadora)', 40000, 45, 'Ondas o recogido', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'fernanda-l'), 'hair_bridal', 'Peinado de novia (con su peinadora)', 80000, 70, 'Velo y tocado', true) on conflict do nothing;
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'fernanda-l'), '/muestras/editorial.jpg', 'Delineado gráfico para editorial', 'makeup_fx', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'fernanda-l') and storage_path = '/muestras/editorial.jpg');
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'fernanda-l'), '/muestras/novia-maquillaje.jpg', 'Novia para sesión de fotos', 'makeup_bridal', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'fernanda-l') and storage_path = '/muestras/novia-maquillaje.jpg');
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'fernanda-l'), '/muestras/ondas.jpg', 'Ondas para alfombra roja', 'hair_styling', null where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'fernanda-l') and storage_path = '/muestras/ondas.jpg');
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'fernanda-l'), 'Vitacura', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'fernanda-l'), 'Las Condes', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'fernanda-l'), 'Lo Barnechea', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'fernanda-l'), 'Providencia', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'fernanda-l'), 'Huechuraba', 8000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'fernanda-l'), 'Santiago', 8000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'fernanda-l'), 'Viña del Mar', 60000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'fernanda-l'), 'Concón', 60000) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'fernanda-l'), 'natural_light', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'fernanda-l'), 'chair', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'fernanda-l'), 'table', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'fernanda-l'), 'outlets', 0) on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'fernanda-l'), 0, '06:00', '23:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'fernanda-l'), 1, '06:00', '23:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'fernanda-l'), 2, '06:00', '23:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'fernanda-l'), 3, '06:00', '23:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'fernanda-l'), 4, '06:00', '23:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'fernanda-l'), 5, '06:00', '23:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'fernanda-l'), 6, '06:00', '23:00') on conflict do nothing;
insert into pros (profile_id, is_sample, slug, display_name, headline, bio, home_commune, years_experience, specialties, brands,
  verification_status, venue_types, team_size, max_people, min_notice_hours, early_start_surcharge_pct,
  trial_offered, trial_price_clp, trial_required_for_bridal, commission_rate, accepted_terms_at)
values (null, true, 'daniela-v', 'Daniela Vera (muestra)', 'Uñas y manos para el gran día', 'Manicurista. Esmaltado permanente, gel y pedicure en tu casa o en el hotel. Todo mi material es esterilizado en autoclave.', 'La Florida', 5, array['Novias','Eventos masivos']::text[], array['OPI','CND Shellac']::text[],
  'verified', array['home','hotel','event_center']::venue_type[], 2, 8, 24, 10,
  false, 0, false, 15, now())
on conflict (slug) do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'daniela-v'), 'nails_manicure', 'Manicure', 15000, 40, 'Esmaltado tradicional', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'daniela-v'), 'nails_gel', 'Esmaltado permanente', 22000, 60, 'Diseño simple', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'daniela-v'), 'nails_pedicure', 'Pedicure', 20000, 50, 'Exfoliación', true) on conflict do nothing;
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'daniela-v'), '/muestras/unas-francesa.jpg', 'Francesa para novia', 'nails_gel', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'daniela-v') and storage_path = '/muestras/unas-francesa.jpg');
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'daniela-v'), '/muestras/unas-nude.jpg', 'Nude con brillo y set esterilizado', 'nails_manicure', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'daniela-v') and storage_path = '/muestras/unas-nude.jpg');
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'daniela-v'), 'La Florida', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'daniela-v'), 'Puente Alto', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'daniela-v'), 'Peñalolén', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'daniela-v'), 'Macul', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'daniela-v'), 'Ñuñoa', 3000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'daniela-v'), 'Providencia', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'daniela-v'), 'Las Condes', 6000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'daniela-v'), 'Pirque', 8000) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'daniela-v'), 'table', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'daniela-v'), 'natural_light', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'daniela-v'), 'outlets', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'daniela-v'), 'chair', 0) on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'daniela-v'), 0, '08:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'daniela-v'), 1, '08:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'daniela-v'), 2, '08:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'daniela-v'), 3, '08:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'daniela-v'), 4, '08:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'daniela-v'), 5, '08:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'daniela-v'), 6, '08:00', '21:00') on conflict do nothing;
insert into pros (profile_id, is_sample, slug, display_name, headline, bio, home_commune, years_experience, specialties, brands,
  verification_status, venue_types, team_size, max_people, min_notice_hours, early_start_surcharge_pct,
  trial_offered, trial_price_clp, trial_required_for_bridal, commission_rate, accepted_terms_at)
values (null, true, 'matias-p', 'Matías Pérez (muestra)', 'Barbería a domicilio para novios', 'Barbero. Corte, barba con toalla caliente y grooming para el novio y los padrinos.', 'Santiago', 7, array['Eventos masivos']::text[], array['Reuzel','Wahl']::text[],
  'verified', array['home','hotel','event_center','office']::venue_type[], 1, 8, 24, 10,
  false, 0, false, 20, now())
on conflict (slug) do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'matias-p'), 'barber', 'Corte y barba', 25000, 40, 'Toalla caliente y bálsamo', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'matias-p'), 'makeup_men', 'Grooming', 15000, 20, 'Matificado', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'matias-p'), 'hair_cut', 'Corte', 18000, 30, 'Lavado', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'matias-p'), 'barber_beard', 'Barba con toalla caliente', 16000, 30, 'Perfilado con navaja y aceite', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'matias-p'), 'barber_groom', 'Paquete novio', 45000, 70, 'Corte, barba, matificado y retoque antes de las fotos', true) on conflict do nothing;
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'matias-p'), '/muestras/barberia.jpg', 'Barba con toalla caliente antes del matrimonio', 'barber', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'matias-p') and storage_path = '/muestras/barberia.jpg');
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'matias-p'), 'Santiago', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'matias-p'), 'Providencia', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'matias-p'), 'Ñuñoa', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'matias-p'), 'Maipú', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'matias-p'), 'Las Condes', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'matias-p'), 'Huechuraba', 5000) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'matias-p'), 'chair', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'matias-p'), 'outlets', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'matias-p'), 'natural_light', 5000) on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'matias-p'), 0, '08:00', '20:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'matias-p'), 1, '08:00', '20:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'matias-p'), 2, '08:00', '20:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'matias-p'), 3, '08:00', '20:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'matias-p'), 4, '08:00', '20:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'matias-p'), 5, '08:00', '20:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'matias-p'), 6, '08:00', '20:00') on conflict do nothing;
insert into pros (profile_id, is_sample, slug, display_name, headline, bio, home_commune, years_experience, specialties, brands,
  verification_status, venue_types, team_size, max_people, min_notice_hours, early_start_surcharge_pct,
  trial_offered, trial_price_clp, trial_required_for_bridal, commission_rate, accepted_terms_at)
values (null, true, 'paula-c', 'Paula Contreras (muestra)', 'Masajes y spa en tu casa', 'Masoterapeuta. Llevo camilla, aceites y toallas. Masajes de relajación y descontracturantes, y spa para despedidas de soltera.', 'Ñuñoa', 6, array['Eventos masivos']::text[], array[]::text[],
  'verified', array['home','hotel','office']::venue_type[], 2, 8, 24, 0,
  false, 0, false, 20, now())
on conflict (slug) do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'paula-c'), 'massage_relax', 'Masaje de relajación', 35000, 60, 'Camilla, aceites y música', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'paula-c'), 'massage_deep', 'Masaje descontracturante', 40000, 60, 'Espalda, cuello y piernas', true) on conflict do nothing;
insert into pro_services (pro_id, category, name, price_per_person_clp, minutes, includes, published) values ((select id from pros where slug = 'paula-c'), 'spa_party', 'Spa para despedidas', 30000, 75, 'Masaje corto, mascarilla y pies', true) on conflict do nothing;
insert into portfolio_photos (pro_id, storage_path, caption, category, approved_at) select (select id from pros where slug = 'paula-c'), '/muestras/masaje.jpg', 'Masaje de relajación a domicilio', 'massage_relax', now() where not exists (select 1 from portfolio_photos where pro_id = (select id from pros where slug = 'paula-c') and storage_path = '/muestras/masaje.jpg');
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'paula-c'), 'Ñuñoa', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'paula-c'), 'Providencia', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'paula-c'), 'Santiago', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'paula-c'), 'La Reina', 0) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'paula-c'), 'Macul', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'paula-c'), 'Las Condes', 5000) on conflict do nothing;
insert into pro_coverage (pro_id, commune, travel_fee_clp) values ((select id from pros where slug = 'paula-c'), 'Peñalolén', 5000) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'paula-c'), 'table', 0) on conflict do nothing;
insert into pro_kit (pro_id, need, price_clp) values ((select id from pros where slug = 'paula-c'), 'outlets', 0) on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'paula-c'), 0, '09:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'paula-c'), 1, '09:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'paula-c'), 2, '09:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'paula-c'), 3, '09:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'paula-c'), 4, '09:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'paula-c'), 5, '09:00', '21:00') on conflict do nothing;
insert into pro_availability (pro_id, weekday, start_time, end_time) values ((select id from pros where slug = 'paula-c'), 6, '09:00', '21:00') on conflict do nothing;
commit;
