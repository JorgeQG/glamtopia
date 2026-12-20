-- Datos de ejemplo para desarrollo. Recintos ficticios, los mismos de la demo.
insert into venues (name, type, commune, access_rules, earliest_access, partner) values
  ('Hotel Andes Plaza (ficticio)', 'hotel', 'Las Condes', 'Registrar a la profesional en recepción con 24 h; ascensor de servicio', '06:00', true),
  ('Casona Los Quillayes (ficticio)', 'event_center', 'Pirque', 'Sala de novias disponible desde 4 horas antes; estacionamiento interior', '08:00', true),
  ('Viña Altos del Maipo (ficticio)', 'event_center', 'Calera de Tango', 'Coordinar con la wedding planner del recinto', '09:00', false);
