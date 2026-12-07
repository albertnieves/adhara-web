-- Cosmética (DECISIONS §202): tipo de producto inmutable, datos y textos de
-- cosmética solo en cosméticos, regla de publicación (INCI, responsable,
-- procedencia y textos en español), lectura pública solo de publicados,
-- escritura con catalog.edit (textos también con content.edit) y MFA, y las
-- dos tablas en la copia diaria.
-- Datos ficticios solo de prueba; la transacción se revierte.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(34);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000291', 'tienda@test.invalid'),
  ('00000000-0000-4000-8000-000000000292', 'encargado@test.invalid'),
  ('00000000-0000-4000-8000-000000000293', 'cliente@test.invalid');

insert into public.staff_members (user_id, role) values
  ('00000000-0000-4000-8000-000000000291', 'store_admin'),
  ('00000000-0000-4000-8000-000000000292', 'viewer');

insert into public.brands (id, slug, name) values
  ('00000000-0000-4000-8000-0000000029b1', 'marca-cosmetica', 'Marca cosmética');
insert into public.products (id, brand_id, slug, name, kind) values
  ('00000000-0000-4000-8000-0000000029c1', '00000000-0000-4000-8000-0000000029b1',
   'serum-publicado', 'Sérum publicado', 'cosmetic'),
  ('00000000-0000-4000-8000-0000000029c2', '00000000-0000-4000-8000-0000000029b1',
   'crema-borrador', 'Crema borrador', 'cosmetic');
insert into public.products (id, brand_id, slug, name) values
  ('00000000-0000-4000-8000-0000000029d1', '00000000-0000-4000-8000-0000000029b1',
   'perfume-de-marca', 'Perfume de marca');
insert into public.product_variants (product_id, label, retail_price_cents, active) values
  ('00000000-0000-4000-8000-0000000029c1', '30 ml', 2490, true),
  ('00000000-0000-4000-8000-0000000029c2', '50 g', 1990, true),
  ('00000000-0000-4000-8000-0000000029d1', null, 4990, true);

create function pg_temp.act_as(user_id text, aal text) returns void
language sql as $$
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', user_id, 'aal', aal, 'role', 'authenticated')::text,
    true
  );
$$;

-- Tipo de producto.
select is(
  (select kind from public.products where id = '00000000-0000-4000-8000-0000000029d1'),
  'perfume', 'el tipo por defecto es perfume');
select throws_ok(
  $$insert into public.products (brand_id, slug, name, kind)
    values ('00000000-0000-4000-8000-0000000029b1', 'otro', 'Otro', 'candle')$$,
  '23514', null, 'solo perfume o cosmetic');
select throws_ok(
  $$update public.products set concentration = 'EDP'
    where id = '00000000-0000-4000-8000-0000000029c2'$$,
  '23514', null, 'un cosmético no tiene concentración');
select throws_ok(
  $$update public.products set audience = 'women'
    where id = '00000000-0000-4000-8000-0000000029c2'$$,
  '23514', null, 'un cosmético no tiene público');
select throws_ok(
  $$update public.products set unboxing_scene = 'jardin'
    where id = '00000000-0000-4000-8000-0000000029c2'$$,
  '23514', null, 'un cosmético no tiene escena 3D');
select throws_ok(
  $$update public.products set kind = 'cosmetic'
    where id = '00000000-0000-4000-8000-0000000029d1'$$,
  '23514', 'kind_is_immutable', 'el tipo no cambia tras crear el producto');

-- Datos de cosmética: solo en cosméticos y con vocabulario cerrado.
select throws_ok(
  $$insert into public.product_cosmetic_details
      (product_id, category, origin_country)
    values ('00000000-0000-4000-8000-0000000029d1', 'cream', 'KR')$$,
  '23514', 'cosmetic_data_requires_cosmetic', 'un perfume no tiene datos de cosmética');
select throws_ok(
  $$insert into public.product_cosmetic_translations (product_id, locale, purpose)
    values ('00000000-0000-4000-8000-0000000029d1', 'es', 'Hidrata')$$,
  '23514', 'cosmetic_data_requires_cosmetic', 'un perfume no tiene textos de cosmética');
select throws_ok(
  $$insert into public.product_cosmetic_details (product_id, category, origin_country)
    values ('00000000-0000-4000-8000-0000000029c2', 'perfume', 'KR')$$,
  '23514', null, 'solo categorías conocidas');
select throws_ok(
  $$insert into public.product_cosmetic_details (product_id, category, origin_country)
    values ('00000000-0000-4000-8000-0000000029c2', 'cream', 'CN')$$,
  '23514', null, 'solo origen Corea o Japón');
select throws_ok(
  $$insert into public.product_cosmetic_details
      (product_id, category, origin_country, routine_step)
    values ('00000000-0000-4000-8000-0000000029c2', 'cream', 'KR', 6)$$,
  '23514', null, 'el paso de la rutina va de 1 a 5');
select throws_ok(
  $$insert into public.product_cosmetic_details
      (product_id, category, origin_country, skin_types)
    values ('00000000-0000-4000-8000-0000000029c2', 'cream', 'KR', '{grasa}')$$,
  '23514', null, 'solo tipos de piel del vocabulario');
select throws_ok(
  $$insert into public.product_cosmetic_details
      (product_id, category, origin_country, pao_months)
    values ('00000000-0000-4000-8000-0000000029c2', 'cream', 'KR', 0)$$,
  '23514', null, 'los meses tras abrir van de 1 a 60');
select lives_ok(
  $$insert into public.product_cosmetic_details
      (product_id, category, origin_country, routine_step, skin_types, pao_months)
    values ('00000000-0000-4000-8000-0000000029c2', 'cream', 'JP', 4,
            '{dry,sensitive}', 12)$$,
  'un borrador guarda datos sin INCI ni responsable');

-- Publicación: datos, procedencia y textos en español.
select throws_ok(
  $$update public.products set status = 'published'
    where id = '00000000-0000-4000-8000-0000000029c1'$$,
  '23514', 'publish_requires_cosmetic_details', 'sin datos de cosmética no se publica');
insert into public.product_cosmetic_details
  (product_id, category, origin_country, routine_step, skin_types, pao_months, inci,
   responsible_person)
values
  ('00000000-0000-4000-8000-0000000029c1', 'essence_serum', 'KR', 3, '{}', 12,
   'Aqua, Glycerin', 'Distribuidora de prueba, S. L. (Calle Falsa 1, Madrid)');
select throws_ok(
  $$update public.products set status = 'published'
    where id = '00000000-0000-4000-8000-0000000029c1'$$,
  '23514', 'publish_requires_cosmetic_details', 'sin procedencia no se publica');
insert into public.product_sources (product_id, source_ref) values
  ('00000000-0000-4000-8000-0000000029c1', 'Ficha del distribuidor (prueba)');
insert into public.product_cosmetic_translations (product_id, locale, purpose, usage)
values ('00000000-0000-4000-8000-0000000029c1', 'es', 'Hidrata', 'Por la mañana');
select throws_ok(
  $$update public.products set status = 'published'
    where id = '00000000-0000-4000-8000-0000000029c1'$$,
  '23514', 'publish_requires_cosmetic_details', 'sin advertencias en español no se publica');
update public.product_cosmetic_translations set warnings = 'Uso externo.'
  where product_id = '00000000-0000-4000-8000-0000000029c1' and locale = 'es';
update public.product_cosmetic_details set inci = '  '
  where product_id = '00000000-0000-4000-8000-0000000029c1';
select throws_ok(
  $$update public.products set status = 'published'
    where id = '00000000-0000-4000-8000-0000000029c1'$$,
  '23514', 'publish_requires_cosmetic_details', 'un INCI en blanco no vale');
update public.product_cosmetic_details set inci = 'Aqua, Glycerin'
  where product_id = '00000000-0000-4000-8000-0000000029c1';
select lives_ok(
  $$update public.products set status = 'published'
    where id = '00000000-0000-4000-8000-0000000029c1'$$,
  'con datos, procedencia y textos en español se publica');
select lives_ok(
  $$update public.products set status = 'published'
    where id = '00000000-0000-4000-8000-0000000029d1'$$,
  'la regla no afecta a los perfumes');

-- Lectura pública: solo cosméticos publicados.
set local role anon;
select is(
  (select array_agg(product_id::text) from public.product_cosmetic_details
   where product_id in ('00000000-0000-4000-8000-0000000029c1',
                        '00000000-0000-4000-8000-0000000029c2')),
  array['00000000-0000-4000-8000-0000000029c1'],
  'anon solo ve los datos del publicado');
select is(
  (select count(*)::int from public.product_cosmetic_translations
   where product_id = '00000000-0000-4000-8000-0000000029c1'),
  1, 'anon lee los textos del publicado');
select throws_ok(
  $$update public.product_cosmetic_details set pao_months = 6
    where product_id = '00000000-0000-4000-8000-0000000029c1'$$,
  '42501', null, 'anon no cambia datos');
reset role;

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-000000000293', 'aal2');
select is(
  (select count(*)::int from public.product_cosmetic_details
   where product_id = '00000000-0000-4000-8000-0000000029c2'),
  0, 'un usuario sin personal no ve los datos del borrador');
select is_empty(
  $$update public.product_cosmetic_details set pao_months = 6
    where product_id = '00000000-0000-4000-8000-0000000029c1' returning 1$$,
  'un usuario sin personal no cambia datos');
select pg_temp.act_as('00000000-0000-4000-8000-000000000292', 'aal2');
select is(
  (select count(*)::int from public.product_cosmetic_details
   where product_id = '00000000-0000-4000-8000-0000000029c2'),
  1, 'el personal ve los datos del borrador');
select is_empty(
  $$update public.product_cosmetic_details set pao_months = 6
    where product_id = '00000000-0000-4000-8000-0000000029c1' returning 1$$,
  'el encargado no cambia datos');
select is_empty(
  $$update public.product_cosmetic_translations set usage = 'x'
    where product_id = '00000000-0000-4000-8000-0000000029c1' returning 1$$,
  'el encargado no cambia textos');
select pg_temp.act_as('00000000-0000-4000-8000-000000000291', 'aal1');
select is_empty(
  $$update public.product_cosmetic_details set pao_months = 6
    where product_id = '00000000-0000-4000-8000-0000000029c1' returning 1$$,
  'sin MFA la tienda no cambia datos');
select pg_temp.act_as('00000000-0000-4000-8000-000000000291', 'aal2');
select isnt_empty(
  $$update public.product_cosmetic_details set pao_months = 6
    where product_id = '00000000-0000-4000-8000-0000000029c1' returning 1$$,
  'store_admin con MFA cambia datos');
select lives_ok(
  $$insert into public.product_cosmetic_translations (product_id, locale, purpose)
    values ('00000000-0000-4000-8000-0000000029c1', 'ca', 'Hidrata')$$,
  'store_admin con MFA da de alta textos');
reset role;

-- Auditoría y copia diaria.
select ok(
  exists (select 1 from public.audit_log
          where entity = 'product_cosmetic_details'
            and entity_id = '00000000-0000-4000-8000-0000000029c1'),
  'los cambios de datos de cosmética quedan auditados');
select ok(
  exists (select 1 from private.control_export_tables()
          where table_name = 'product_cosmetic_details'),
  'los datos de cosmética entran en la copia diaria');
select ok(
  exists (select 1 from private.control_export_tables()
          where table_name = 'product_cosmetic_translations'),
  'los textos de cosmética entran en la copia diaria');

select * from finish();
rollback;
