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

-- Una cosmética ficticia publicada (§209), con el mismo coste centinela, para
-- tests/e2e/cosmetics.spec.ts y cost-leak.spec.ts.
insert into public.brands (id, slug, name) values
  ('00000000-0000-4000-8000-00000000ce11', 'marca-cosmetica-prueba',
   'Marca cosmética (prueba)');
insert into public.products
  (id, brand_id, slug, name, category, origin, cosmetic_type, skin_types,
   ingredients, pao_months, responsible_person) values
  ('00000000-0000-4000-8000-00000000ce12', '00000000-0000-4000-8000-00000000ce11',
   'serum-de-prueba', 'Sérum de prueba', 'cosmetic', 'korea', 'serum',
   '{dry,sensitive}', 'Ingrediente ficticio uno, ingrediente ficticio dos', 12,
   'Responsable ficticio, S. L., calle de Prueba, 1, 00000 Ciudad');
-- En inglés faltan el modo de empleo y las advertencias: salen en español.
insert into public.product_translations
  (product_id, locale, tagline, description, usage, warnings) values
  ('00000000-0000-4000-8000-00000000ce12', 'es', 'Cosmética ficticia de pruebas',
   'Descripción ficticia.', 'Modo de empleo ficticio.', 'Advertencia ficticia.'),
  ('00000000-0000-4000-8000-00000000ce12', 'ca', 'Cosmètica fictícia de proves',
   'Descripció fictícia.', 'Mode d’ús fictici.', 'Advertència fictícia.'),
  ('00000000-0000-4000-8000-00000000ce12', 'en', 'Fictitious test cosmetic',
   'Fictitious description.', null, null);
insert into public.product_sources (product_id, source_ref) values
  ('00000000-0000-4000-8000-00000000ce12', 'Datos ficticios de prueba');
insert into public.product_variants
  (id, product_id, size_ml, retail_price_cents, active) values
  ('00000000-0000-4000-8000-00000000ce13', '00000000-0000-4000-8000-00000000ce12',
   30, 1990, true);
insert into internal.variant_cost_records (variant_id, cost_net_cents, note) values
  ('00000000-0000-4000-8000-00000000ce13', 987654, 'Coste centinela 987654');
update public.products set status = 'published'
  where id = '00000000-0000-4000-8000-00000000ce12';

commit;
