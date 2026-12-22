-- Solo para la base local efímera de CI (e2e.yml, paso de Lighthouse, después
-- de las pruebas). Nunca en atelier-dev ni en producción: datos ficticios.
--
-- Un perfume publicado con la escena 3D del piloto de Asad y su foto, para
-- medir la ficha con 3D (scripts/lighthouse.ts): la foto se ve primero y
-- three.js no se descarga hasta pulsar «Abrir la caja en 3D».
--
-- Y el protagonista de la portada (`HERO_FILM.slug`, §204) con su pirámide:
-- con él, la portada es la secuencia del scroll y no la fija. La mide
-- Lighthouse y la prueba tests/e2e/home-film.spec.ts.
begin;

insert into public.products (id, brand_id, slug, name, unboxing_scene) values
  ('00000000-0000-4000-8000-0000000003d1', '00000000-0000-4000-8000-00000000ce01',
   'perfume-escena-3d', 'Perfume con escena 3D (prueba)', 'asad');

insert into public.product_sources (product_id, source_ref) values
  ('00000000-0000-4000-8000-0000000003d1', 'tests/fixtures/lighthouse.sql');

insert into public.product_translations (product_id, locale, tagline) values
  ('00000000-0000-4000-8000-0000000003d1', 'es', 'Ficha ficticia para medir el 3D'),
  ('00000000-0000-4000-8000-0000000003d1', 'ca', 'Fitxa fictícia per mesurar el 3D'),
  ('00000000-0000-4000-8000-0000000003d1', 'en', 'Fictitious product to measure the 3D view');

insert into public.product_variants
  (product_id, size_ml, retail_price_cents, active) values
  ('00000000-0000-4000-8000-0000000003d1', 100, 4990, true);

-- La foto del piloto que ya sirve la web (public/media/pilot), provisional.
insert into public.product_media
  (product_id, url, alt, role, origin, source, provisional, position) values
  ('00000000-0000-4000-8000-0000000003d1', '/media/pilot/asad/official_asad-2.jpg',
   'Foto de prueba', 'hero', 'brand_official', 'tests/fixtures/lighthouse.sql',
   true, 0);

insert into public.products (id, brand_id, slug, name) values
  ('00000000-0000-4000-8000-0000000003d2', '00000000-0000-4000-8000-00000000ce01',
   'khamrah', 'Protagonista (prueba)');
insert into public.product_sources (product_id, source_ref) values
  ('00000000-0000-4000-8000-0000000003d2', 'tests/fixtures/lighthouse.sql');
insert into public.product_translations (product_id, locale, tagline) values
  ('00000000-0000-4000-8000-0000000003d2', 'es', 'Protagonista ficticio de la portada'),
  ('00000000-0000-4000-8000-0000000003d2', 'ca', 'Protagonista fictici de la portada'),
  ('00000000-0000-4000-8000-0000000003d2', 'en', 'Fictitious star of the home page');
insert into public.product_variants
  (product_id, size_ml, retail_price_cents, active) values
  ('00000000-0000-4000-8000-0000000003d2', 100, 4990, true);
insert into public.product_media
  (product_id, url, alt, role, origin, source, provisional, position) values
  ('00000000-0000-4000-8000-0000000003d2', '/media/pilot/asad/official_asad-2.jpg',
   'Foto de prueba', 'hero', 'brand_official', 'tests/fixtures/lighthouse.sql',
   true, 0);
insert into public.product_scent_profiles
  (product_id, top_notes, heart_notes, base_notes, families, source_url) values
  ('00000000-0000-4000-8000-0000000003d2', '{cinnamon,bergamot}', '{dates,praline}',
   '{vanilla,myrrh}', '{gourmand,spicy}', 'https://example.com/ficha-de-prueba');

update public.products set status = 'published'
  where id in ('00000000-0000-4000-8000-0000000003d1',
               '00000000-0000-4000-8000-0000000003d2');

commit;
