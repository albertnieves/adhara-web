-- Solo para la base local efímera de CI (e2e.yml). Nunca en atelier-dev ni en
-- producción: los datos son ficticios.
--
-- Un perfume publicado con un coste centinela de 987654 céntimos y un
-- proveedor y una referencia de proveedor que contienen el mismo número.
-- tests/e2e/cost-leak.spec.ts comprueba que el centinela no aparece en
-- ninguna respuesta pública (HTML, carga RSC, JSON ni cabeceras).
begin;

insert into public.brands (id, slug, name) values
  ('00000000-0000-4000-8000-00000000ce01', 'marca-centinela',
   'Marca centinela (prueba)');

insert into public.products (id, brand_id, slug, name) values
  ('00000000-0000-4000-8000-00000000ce02', '00000000-0000-4000-8000-00000000ce01',
   'perfume-centinela', 'Perfume centinela (prueba)');
-- Procedencia con el centinela: solo la lee el personal (DECISIONS §158) y
-- cost-leak.spec.ts comprueba que la API pública no la da.
insert into public.product_sources (product_id, source_ref) values
  ('00000000-0000-4000-8000-00000000ce02',
   'Compra al Proveedor centinela 987654 (tests/fixtures/test-db.sql)');

insert into public.product_translations (product_id, locale, tagline) values
  ('00000000-0000-4000-8000-00000000ce02', 'es', 'Ficha ficticia de pruebas'),
  ('00000000-0000-4000-8000-00000000ce02', 'ca', 'Fitxa fictícia de proves'),
  ('00000000-0000-4000-8000-00000000ce02', 'en', 'Fictitious test product');

insert into public.product_variants
  (id, product_id, size_ml, retail_price_cents, active) values
  ('00000000-0000-4000-8000-00000000ce03', '00000000-0000-4000-8000-00000000ce02',
   100, 4990, true);

insert into internal.variant_cost_records (variant_id, cost_net_cents, note) values
  ('00000000-0000-4000-8000-00000000ce03', 987654, 'Coste centinela 987654');

insert into internal.suppliers (id, name, lead_time_days) values
  ('00000000-0000-4000-8000-00000000ce04', 'Proveedor centinela 987654', 7);

insert into internal.supplier_variants (supplier_id, variant_id, supplier_sku) values
  ('00000000-0000-4000-8000-00000000ce04', '00000000-0000-4000-8000-00000000ce03',
   'REF-987654');

update public.products set status = 'published'
  where id = '00000000-0000-4000-8000-00000000ce02';

-- Perfil olfativo ficticio para tests/e2e/newsletter-scent.spec.ts.
insert into public.product_scent_profiles
  (product_id, top_notes, heart_notes, base_notes, families, seasons,
   times_of_day, source_url)
values
  ('00000000-0000-4000-8000-00000000ce02', '{bergamot}', '{rose}', '{amber}',
   '{floral}', '{winter}', '{night}', 'https://example.invalid/centinela');

-- Cosmético ficticio para tests/e2e/cosmetics.spec.ts (DECISIONS §202): marca
-- propia (sin «centinela» en el nombre, para no cambiar las búsquedas de
-- perfume), ficha completa y procedencia, porque publicar la exige.
insert into public.brands (id, slug, name) values
  ('00000000-0000-4000-8000-00000000c051', 'casa-cosmetica-prueba',
   'Casa cosmética (prueba)');

insert into public.products (id, brand_id, slug, name, kind) values
  ('00000000-0000-4000-8000-00000000c052', '00000000-0000-4000-8000-00000000c051',
   'serum-de-prueba', 'Sérum de prueba (ficticio)', 'cosmetic');

insert into public.product_sources (product_id, source_ref) values
  ('00000000-0000-4000-8000-00000000c052',
   'Ficha ficticia de pruebas (tests/fixtures/test-db.sql)');

insert into public.product_translations (product_id, locale, tagline) values
  ('00000000-0000-4000-8000-00000000c052', 'es', 'Cosmético ficticio de pruebas'),
  ('00000000-0000-4000-8000-00000000c052', 'ca', 'Cosmètic fictici de proves'),
  ('00000000-0000-4000-8000-00000000c052', 'en', 'Fictitious test cosmetic');

insert into public.product_variants
  (id, product_id, label, retail_price_cents, active) values
  ('00000000-0000-4000-8000-00000000c053', '00000000-0000-4000-8000-00000000c052',
   '30 ml', 2490, true);

insert into public.product_cosmetic_details
  (product_id, category, routine_step, origin_country, skin_types, pao_months,
   inci, responsible_person)
values
  ('00000000-0000-4000-8000-00000000c052', 'essence_serum', 3, 'KR',
   '{dry,sensitive}', 12, 'Aqua, Glycerin, Niacinamide (ficticio)',
   'Responsable ficticio de pruebas, Calle Inventada 1, 08000 Barcelona');

insert into public.product_cosmetic_translations
  (product_id, locale, texture, purpose, usage, warnings)
values
  ('00000000-0000-4000-8000-00000000c052', 'es', 'Gel ligero',
   'Finalidad ficticia de pruebas.', 'Modo de uso ficticio.',
   'Advertencias ficticias.'),
  ('00000000-0000-4000-8000-00000000c052', 'ca', 'Gel lleuger',
   'Finalitat fictícia de proves.', 'Mode d’ús fictici.',
   'Advertiments ficticis.'),
  ('00000000-0000-4000-8000-00000000c052', 'en', 'Light gel',
   'Fictitious test purpose.', 'Fictitious directions.',
   'Fictitious warnings.');

update public.products set status = 'published'
  where id = '00000000-0000-4000-8000-00000000c052';

commit;
