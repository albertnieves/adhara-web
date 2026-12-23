-- Cosmética coreana y japonesa: categorías que no se mezclan, publicación con
-- origen y tipo, y la misma autorización que los perfumes.
-- Datos ficticios solo de prueba; la transacción se revierte.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(18);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000291', 'tienda29@test.invalid'),
  ('00000000-0000-4000-8000-000000000292', 'cliente29@test.invalid');
insert into public.staff_members (user_id, role) values
  ('00000000-0000-4000-8000-000000000291', 'store_admin');

insert into public.brands (id, slug, name) values
  ('00000000-0000-4000-8000-000000002900', 'marca-29', 'Marca 29');
insert into public.products (id, brand_id, slug, name) values
  ('00000000-0000-4000-8000-000000002901', '00000000-0000-4000-8000-000000002900',
   'perfume-29', 'Perfume 29');
insert into public.products (id, brand_id, slug, name, category) values
  ('00000000-0000-4000-8000-000000002902', '00000000-0000-4000-8000-000000002900',
   'serum-29', 'Sérum 29', 'cosmetic');
insert into public.product_variants (product_id, size_ml, retail_price_cents) values
  ('00000000-0000-4000-8000-000000002901', 100, 4990),
  ('00000000-0000-4000-8000-000000002902', 30, 1990);

create function pg_temp.act_as(user_id text, aal text) returns void
language sql as $$
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', user_id, 'aal', aal, 'role', 'authenticated')::text,
    true
  );
$$;

select is(
  (select category from public.products where slug = 'perfume-29'), 'perfume',
  'sin decir nada, un producto es un perfume');

-- Valores y mezcla de categorías.
select throws_ok(
  $$update public.products set category = 'jabon' where slug = 'serum-29'$$,
  '23514', null, 'solo categorías conocidas');
select throws_ok(
  $$update public.products set origin = 'france' where slug = 'serum-29'$$,
  '23514', null, 'solo Corea y Japón');
select throws_ok(
  $$update public.products set cosmetic_type = 'perfume' where slug = 'serum-29'$$,
  '23514', null, 'solo tipos conocidos');
select throws_ok(
  $$update public.products set skin_types = '{dry,azul}' where slug = 'serum-29'$$,
  '23514', null, 'solo tipos de piel conocidos');
select throws_ok(
  $$update public.products set pao_months = 0 where slug = 'serum-29'$$,
  '23514', null, 'la duración una vez abierto es de 1 a 60 meses');
select throws_ok(
  $$update public.products set origin = 'korea' where slug = 'perfume-29'$$,
  '23514', null, 'un perfume no lleva datos de cosmética');
select throws_ok(
  $$update public.products set concentration = 'EDP' where slug = 'serum-29'$$,
  '23514', null, 'una cosmética no lleva concentración');

-- Publicación.
select throws_ok(
  $$update public.products set status = 'published' where slug = 'serum-29'$$,
  '23514', 'publish_requires_cosmetic_data',
  'sin origen ni tipo no se publica');
select lives_ok(
  $$update public.products
    set origin = 'korea', cosmetic_type = 'serum', skin_types = '{dry,sensitive}',
        ingredients = 'Aqua, Glycerin', pao_months = 12, status = 'published'
    where slug = 'serum-29'$$,
  'con origen y tipo, sí');
select throws_ok(
  $$update public.products set cosmetic_type = null where slug = 'serum-29'$$,
  '23514', 'publish_requires_cosmetic_data',
  'publicada, no puede quedarse sin tipo');
select lives_ok(
  $$update public.products set status = 'published' where slug = 'perfume-29'$$,
  'un perfume se publica como siempre');
insert into public.products (brand_id, slug, name, category, origin) values
  ('00000000-0000-4000-8000-000000002900', 'crema-29', 'Crema 29', 'cosmetic', 'japan');

-- Autorización: la misma RLS de products.
set local role anon;
select results_eq(
  $$select slug from public.products where category = 'cosmetic'
    and slug like '%-29' order by slug$$,
  array['serum-29'], 'el público solo ve la cosmética publicada');
reset role;

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-000000000292', 'aal1');
select is_empty(
  $$update public.products set origin = 'japan' where slug = 'serum-29' returning id$$,
  'un cliente no cambia una cosmética');
select pg_temp.act_as('00000000-0000-4000-8000-000000000291', 'aal1');
select is_empty(
  $$update public.products set origin = 'japan' where slug = 'crema-29' returning id$$,
  'el personal sin MFA tampoco');
select pg_temp.act_as('00000000-0000-4000-8000-000000000291', 'aal2');
select isnt_empty(
  $$update public.products set cosmetic_type = 'moisturizer' where slug = 'crema-29' returning id$$,
  'el personal con catalog.edit y MFA, sí');
reset role;

select is(
  (select count(*)::int from pg_trigger
   where tgname = 'products_cosmetic_publication' and tgenabled = 'O'),
  1, 'la guarda de publicación está activa');

select ok(
  pg_get_functiondef('public.admin_control_data_quality()'::regprocedure)
    like '%p.category = ''perfume''%',
  'la calidad de los datos no pide perfil olfativo a una cosmética');

select * from finish();
rollback;
