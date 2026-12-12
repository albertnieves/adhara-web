-- Hitos del control (DECISIONS §203): solo el titular con MFA, tabla de
-- internal fuera de la API, un único hito destacado, criterios que se
-- sueltan al borrar su hito, datos de la apertura y actividad del control.
-- Datos ficticios; la transacción se revierte.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(30);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000002901', 'titular@test.invalid'),
  ('00000000-0000-4000-8000-000000002902', 'tienda@test.invalid'),
  ('00000000-0000-4000-8000-000000002903', 'otro-sistema@test.invalid');

insert into public.staff_members (user_id, role) values
  ('00000000-0000-4000-8000-000000002901', 'system_admin'),
  ('00000000-0000-4000-8000-000000002902', 'store_admin'),
  ('00000000-0000-4000-8000-000000002903', 'system_admin');

insert into internal.control_owners (user_id) values
  ('00000000-0000-4000-8000-000000002901');

create function pg_temp.act_as(user_id text, aal text) returns void
language sql as $$
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', user_id, 'aal', aal, 'role', 'authenticated')::text,
    true
  );
$$;

-- Datos de la apertura: el resto del catálogo de la base de pruebas queda
-- fuera de la tienda para contar solo estos dos formatos.
update public.products set status = 'draft' where status = 'published';
insert into public.brands (id, slug, name) values
  ('00000000-0000-4000-8000-0000000029b1', 'marca-hitos', 'Marca de hitos');
insert into public.products (id, brand_id, slug, name, status) values
  ('00000000-0000-4000-8000-0000000029a1', '00000000-0000-4000-8000-0000000029b1',
   'perfume-hitos', 'Perfume de hitos', 'draft');
insert into public.product_variants (id, product_id, size_ml, retail_price_cents, shipping_weight_g) values
  ('00000000-0000-4000-8000-0000000029c1', '00000000-0000-4000-8000-0000000029a1', 100, 4995, 420),
  ('00000000-0000-4000-8000-0000000029c2', '00000000-0000-4000-8000-0000000029a1', 50, 2995, null);
update public.products set status = 'published'
where id = '00000000-0000-4000-8000-0000000029a1';
delete from public.orders where status = 'pending_payment';
insert into public.orders (request_id, locale, fulfillment, location_id, items_cents,
  total_cents, reserved_until, created_at)
select gen_random_uuid(), 'es', 'click_collect', l.id, 2995, 2995, now(), now() - interval '2 days'
from public.stock_locations l where l.code = 'castelldefels';
insert into public.orders (request_id, locale, fulfillment, location_id, items_cents,
  total_cents, reserved_until, created_at)
select gen_random_uuid(), 'es', 'click_collect', l.id, 2995, 2995, now(), now() - interval '1 hour'
from public.stock_locations l where l.code = 'castelldefels';

-- ---------------------------------------------------------------------------
-- Tabla y copia diaria
-- ---------------------------------------------------------------------------

select has_table('internal', 'control_milestones', 'existe la tabla de hitos');
select ok(
  (select c.relrowsecurity from pg_class c
   where c.oid = 'internal.control_milestones'::regclass),
  'los hitos tienen RLS');
select ok(
  not has_table_privilege('anon', 'internal.control_milestones', 'select')
  and not has_table_privilege('authenticated', 'internal.control_milestones', 'select,insert,update,delete'),
  'ni anon ni authenticated tocan la tabla de hitos');
select ok(
  (select min(sort_order) filter (where table_name = 'control_milestones')
        < min(sort_order) filter (where table_name = 'control_tasks')
   from private.control_export_tables()),
  'la copia diaria incluye los hitos antes que las tareas');

-- ---------------------------------------------------------------------------
-- Quién entra
-- ---------------------------------------------------------------------------

set local role anon;
select throws_ok('select * from public.admin_control_milestones()', '42501', null,
  'anon no lee hitos');
reset role;

set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-000000002902', 'aal2');
select throws_ok('select * from public.admin_control_milestones()', '42501', 'forbidden',
  'el administrador de la tienda no lee hitos');
select throws_ok($$select public.admin_control_save_milestone(null, 'Hito')$$,
  '42501', 'forbidden', 'ni los crea');
select throws_ok('select * from public.admin_control_opening_facts()', '42501', 'forbidden',
  'ni lee los datos de la apertura');
select throws_ok('select * from public.admin_control_activity()', '42501', 'forbidden',
  'ni la actividad');
select pg_temp.act_as('00000000-0000-4000-8000-000000002903', 'aal2');
select throws_ok($$select public.admin_control_delete_milestone(gen_random_uuid())$$,
  '42501', 'forbidden', 'otro administrador del sistema no borra hitos');
select pg_temp.act_as('00000000-0000-4000-8000-000000002901', 'aal1');
select throws_ok('select * from public.admin_control_milestones()', '42501', 'forbidden',
  'sin MFA, ni el titular');

-- ---------------------------------------------------------------------------
-- Hitos
-- ---------------------------------------------------------------------------

select pg_temp.act_as('00000000-0000-4000-8000-000000002901', 'aal2');
create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;

insert into ids values ('a', public.admin_control_save_milestone(
  null, '  Abrir la venta  ', 'Criterios para anunciar', '2026-12-16', 1, true, false));
select is((select title from public.admin_control_milestones() where id = (select id from ids where name = 'a')),
  'Abrir la venta', 'guarda el hito sin espacios sobrantes');
select is((select featured from public.admin_control_milestones() where id = (select id from ids where name = 'a')),
  true, 'y destacado');

insert into ids values ('b', public.admin_control_save_milestone(
  null, 'Después de abrir', null, null, 2, true, false));
select is((select count(*)::int from public.admin_control_milestones() where featured), 1,
  'nunca hay dos hitos destacados');
select is((select id from public.admin_control_milestones() where featured),
  (select id from ids where name = 'b'), 'el último destacado gana');

select throws_ok($$select public.admin_control_save_milestone(gen_random_uuid(), 'X')$$,
  '22023', 'unknown_record', 'editar un hito que no existe avisa');
select throws_ok($$select public.admin_control_save_milestone(null, '   ')$$,
  '23514', null, 'el título es obligatorio');

-- ---------------------------------------------------------------------------
-- Tareas con hito, criterio y comprobación
-- ---------------------------------------------------------------------------

insert into ids values ('t', public.admin_control_save_task(
  null, 'Pesar los formatos', 'business', 'pending', 'high', 'client', '2026-12-12', null,
  (select id from ids where name = 'a'), true, 'weights'));
select results_eq(
  $$select milestone_id, criterion, check_key from public.admin_control_tasks()
    where id = (select id from ids where name = 't')$$,
  $$select (select id from ids where name = 'a'), true, 'weights'::text$$,
  'la tarea guarda hito, criterio y comprobación');
select isnt((select updated_at from public.admin_control_tasks() where id = (select id from ids where name = 't')),
  null, 'y devuelve cuándo cambió');
select throws_ok(
  $$select public.admin_control_save_task(null, 'X', 'project', 'pending', 'normal', 'me',
    null, null, null, false, 'nope')$$,
  '23514', null, 'rechaza una comprobación que no existe');
select throws_ok(
  $$select public.admin_control_save_task(null, 'X', 'project', 'pending', 'normal', 'me',
    null, null, null, true, null)$$,
  '23514', null, 'un criterio necesita hito');

select lives_ok($$select public.admin_control_delete_milestone((select id from ids where name = 'a'))$$,
  'borra el hito');
select results_eq(
  $$select milestone_id, criterion from public.admin_control_tasks()
    where id = (select id from ids where name = 't')$$,
  $$select null::uuid, false$$,
  'la tarea sigue, sin hito ni criterio');
select throws_ok($$select public.admin_control_delete_milestone((select id from ids where name = 'a'))$$,
  '22023', 'unknown_record', 'borrar dos veces avisa');

-- ---------------------------------------------------------------------------
-- Datos de la apertura y actividad
-- ---------------------------------------------------------------------------

select results_eq(
  $$select published_variants, weighted_variants, stale_unpaid_orders
    from public.admin_control_opening_facts()$$,
  $$values (2, 1, 1)$$,
  'cuenta formatos publicados, con peso y pedidos sin pagar de más de 24 h');
select is(
  (select max_weight_g from public.admin_control_opening_facts()),
  (select s.max_weight_g from public.shipping_settings s limit 1),
  'y el peso máximo con envío');
select is(
  (select peninsula_active from public.admin_control_opening_facts()),
  coalesce((select r.active from public.shipping_rates r where r.zone = 'peninsula'), false),
  'y si la península está activa');

select ok(
  (select count(*) from public.admin_control_activity(50)) >= 4,
  'la actividad recoge altas y borrados del control');
select is(
  (select action from public.admin_control_activity(1)),
  'control.milestone_deleted', 'de la más reciente a la más antigua');
select is(
  (select count(*)::int from public.admin_control_activity(50)
   where action not like 'control.%'),
  0, 'solo acciones del control');

reset role;
select * from finish();
rollback;
