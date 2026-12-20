-- Categorías nuevas: Masajes y spa, y más servicios de Barbería.
alter table pro_services drop constraint pro_services_category_check;
alter table pro_services add constraint pro_services_category_check check (category in (
  'makeup_social','makeup_bridal','makeup_men','makeup_fx','hair_styling','hair_bridal','hair_blowout',
  'hair_cut','hair_kids','barber','barber_beard','barber_groom','nails_manicure','nails_gel','nails_pedicure',
  'brows','lashes','massage_relax','massage_deep','spa_party'));

-- create_event no cambia: busca el precio por categoría en pro_services.
