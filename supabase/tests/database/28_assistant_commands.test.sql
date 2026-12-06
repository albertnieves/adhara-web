-- Ayudante: historial de órdenes de solo inserción. Cada persona con
-- agent.use y MFA registra lo suyo y lo ve; staff.manage lo ve todo; nadie
-- lo modifica ni lo borra. Datos ficticios; la transacción se revierte.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000002801', 'sistema@test.invalid'),
  ('00000000-0000-4000-8000-000000002802', 'tienda@test.invalid'),
  ('00000000-0000-4000-8000-000000002803', 'encargado@test.invalid'),
  ('00000000-0000-4000-8000-000000002804', 'cliente@test.invalid');

insert into public.staff_members (user_id, role) values
  ('00000000-0000-4000-8000-000000002801', 'system_admin'),
  ('00000000-0000-4000-8000-000000002802', 'store_admin'),
  ('00000000-0000-4000-8000-000000002803', 'viewer');

create function pg_temp.act_as(user_id text, aal text) returns void
language sql as $$
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', user_id, 'aal', aal, 'role', 'authenticated')::text,
    true
  );
$$;

select has_table('public', 'assistant_commands', 'existe el historial del ayudante');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.assistant_commands'::regclass),
  'el historial tiene RLS'
);

-- La tienda (store_admin, agent.use) registra lo suyo con MFA.
set local role authenticated;
select pg_temp.act_as('00000000-0000-4000-8000-000000002802', 'aal2');
select lives_ok(
  $$insert into public.assistant_commands (text, intent, status, payload)
    values ('han entrado 5 de asad', 'receive', 'executed', '{"plan": {}}')$$,
  'quien tiene agent.use registra su orden'
);
select is(
  (select user_id::text from public.assistant_commands order by id desc limit 1),
  '00000000-0000-4000-8000-000000002802', 'la orden queda a su nombre'
);
select lives_ok(
  $$insert into public.assistant_commands (text, intent, status, undoes_id)
    select 'deshacer', 'undo', 'executed', max(id) from public.assistant_commands$$,
  'deshacer referencia la orden deshecha'
);
select throws_ok(
  $$insert into public.assistant_commands (user_id, text, intent, status)
    values ('00000000-0000-4000-8000-000000002803', 'x', 'help', 'answered')$$,
  '42501', null, 'no se registra a nombre de otra persona'
);
select throws_ok(
  $$insert into public.assistant_commands (text, intent, status)
    values ('x', 'help', 'inventado')$$,
  '23514', null, 'el estado tiene que ser uno conocido'
);
select throws_ok(
  $$update public.assistant_commands set status = 'failed'$$,
  '42501', null, 'el historial no se modifica'
);
select throws_ok(
  $$delete from public.assistant_commands$$,
  '42501', null, 'el historial no se borra'
);

-- Sin MFA no registra.
select pg_temp.act_as('00000000-0000-4000-8000-000000002802', 'aal1');
select throws_ok(
  $$insert into public.assistant_commands (text, intent, status)
    values ('x', 'help', 'answered')$$,
  '42501', null, 'sin MFA no se registra'
);

-- Cada persona ve lo suyo; staff.manage, todo.
select pg_temp.act_as('00000000-0000-4000-8000-000000002803', 'aal2');
select is(
  (select count(*)::integer from public.assistant_commands), 0,
  'el encargado no ve las órdenes de otra persona'
);
select pg_temp.act_as('00000000-0000-4000-8000-000000002801', 'aal2');
select is(
  (select count(*)::integer from public.assistant_commands), 2,
  'el administrador del sistema ve todo el historial'
);

-- Un usuario que no es personal no registra ni ve nada.
select pg_temp.act_as('00000000-0000-4000-8000-000000002804', 'aal2');
select throws_ok(
  $$insert into public.assistant_commands (text, intent, status)
    values ('x', 'help', 'answered')$$,
  '42501', null, 'un usuario que no es personal no registra'
);

set local role anon;
select throws_ok(
  $$select count(*) from public.assistant_commands$$,
  '42501', null, 'anon no lee el historial'
);

select * from finish();
rollback;
