-- Hitos del proyecto en el control (/admin/control, DECISIONS §203).
-- Las tareas se agrupan en hitos con fecha objetivo; un hito puede destacarse
-- en el Resumen («Camino a…») y sus tareas criterio se contrastan con datos
-- reales (comprobaciones automáticas). Todo en internal, fuera de la API, y
-- solo con funciones admin_control_* que exigen business.control con MFA y
-- ser titular (DECISIONS §127).

-- ---------------------------------------------------------------------------
-- Hitos
-- ---------------------------------------------------------------------------

create table internal.control_milestones (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text check (char_length(description) <= 1000),
  target_on date,
  position integer not null default 0 check (position between 0 and 10000),
  -- El hito del semáforo del Resumen: como mucho uno.
  featured boolean not null default false,
  -- Cerrado: fuera de la lista por defecto.
  archived boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index control_milestones_one_featured
  on internal.control_milestones (featured) where featured;

create trigger control_milestones_updated_at
  before update on internal.control_milestones
  for each row execute function private.set_updated_at();

alter table internal.control_milestones enable row level security;
revoke all on internal.control_milestones from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Tareas: hito, criterio y comprobación automática
-- ---------------------------------------------------------------------------

alter table internal.control_tasks
  add column milestone_id uuid
    references internal.control_milestones (id) on delete set null,
  -- Criterio para cerrar su hito (cuenta en el progreso y el semáforo).
  add column criterion boolean not null default false,
  -- Comprobación con datos reales que acompaña a la tarea (opening-checks.ts).
  add column check_key text check (check_key in (
    'payment_live', 'weights', 'max_weight', 'shipping_on', 'test_orders',
    'backups', 'migrations'
  )),
  add constraint criterion_needs_milestone
    check (not criterion or milestone_id is not null);

create index control_tasks_milestone_idx on internal.control_tasks (milestone_id);

-- Al borrar un hito, «on delete set null» deja la tarea sin hito: el criterio
-- se suelta a la vez para no violar criterion_needs_milestone.
create function private.control_task_release_criterion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.milestone_id is null then
    new.criterion := false;
  end if;
  return new;
end;
$$;

create trigger control_tasks_release_criterion
  before update of milestone_id on internal.control_tasks
  for each row execute function private.control_task_release_criterion();

revoke execute on function private.control_task_release_criterion() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Funciones de hitos
-- ---------------------------------------------------------------------------

create function public.admin_control_milestones()
returns table (
  id uuid,
  title text,
  description text,
  target_on date,
  "position" integer,
  featured boolean,
  archived boolean,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business_control();
  return query
    select m.id, m.title, m.description, m.target_on, m.position, m.featured,
           m.archived, m.created_at, m.updated_at
    from internal.control_milestones m
    order by m.position, m.created_at, m.id;
end;
$$;

create function public.admin_control_save_milestone(
  p_id uuid,
  p_title text,
  p_description text default null,
  p_target_on date default null,
  p_position integer default 0,
  p_featured boolean default false,
  p_archived boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_after internal.control_milestones;
begin
  perform private.require_business_control();
  if p_id is not null and not exists (
    select 1 from internal.control_milestones m where m.id = p_id
  ) then
    raise exception 'unknown_record' using errcode = '22023';
  end if;
  -- Un solo destacado: el nuevo sustituye al anterior.
  if p_featured then
    update internal.control_milestones m
    set featured = false
    where m.featured and m.id is distinct from p_id;
  end if;

  if p_id is null then
    insert into internal.control_milestones (
      title, description, target_on, position, featured, archived, created_by
    ) values (
      btrim(p_title), nullif(btrim(p_description), ''), p_target_on,
      coalesce(p_position, 0), coalesce(p_featured, false), coalesce(p_archived, false),
      (select auth.uid())
    )
    returning * into v_after;
  else
    update internal.control_milestones m
    set title = btrim(p_title),
        description = nullif(btrim(p_description), ''),
        target_on = p_target_on,
        position = coalesce(p_position, 0),
        featured = coalesce(p_featured, false),
        archived = coalesce(p_archived, false)
    where m.id = p_id
    returning * into v_after;
  end if;

  insert into public.audit_log (actor_id, action, entity, entity_id, after)
  values ((select auth.uid()),
          case when p_id is null then 'control.milestone_created' else 'control.milestone_updated' end,
          'control_milestone', v_after.id::text,
          jsonb_build_object('title', v_after.title, 'featured', v_after.featured,
                             'archived', v_after.archived));
  return v_after.id;
end;
$$;

create function public.admin_control_delete_milestone(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
begin
  perform private.require_business_control();
  delete from internal.control_milestones m where m.id = p_id returning m.title into v_title;
  if not found then
    raise exception 'unknown_record' using errcode = '22023';
  end if;
  insert into public.audit_log (actor_id, action, entity, entity_id, before)
  values ((select auth.uid()), 'control.milestone_deleted', 'control_milestone', p_id::text,
          jsonb_build_object('title', v_title));
end;
$$;

-- ---------------------------------------------------------------------------
-- Tareas: lectura y alta con los campos nuevos (cambian la firma y el tipo)
-- ---------------------------------------------------------------------------

drop function public.admin_control_tasks();
drop function public.admin_control_save_task(uuid, text, text, text, text, text, date, text);

create function public.admin_control_tasks()
returns table (
  id uuid,
  title text,
  area text,
  status text,
  priority text,
  owner text,
  due_on date,
  notes text,
  completed_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  milestone_id uuid,
  criterion boolean,
  check_key text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business_control();
  return query
    select t.id, t.title, t.area, t.status, t.priority, t.owner, t.due_on,
           t.notes, t.completed_at, t.created_at, t.updated_at,
           t.milestone_id, t.criterion, t.check_key
    from internal.control_tasks t
    order by t.created_at, t.id;
end;
$$;

create function public.admin_control_save_task(
  p_id uuid,
  p_title text,
  p_area text,
  p_status text,
  p_priority text,
  p_owner text,
  p_due_on date default null,
  p_notes text default null,
  p_milestone_id uuid default null,
  p_criterion boolean default false,
  p_check_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_before internal.control_tasks;
  v_after internal.control_tasks;
begin
  perform private.require_business_control();
  if p_id is null then
    insert into internal.control_tasks (
      title, area, status, priority, owner, due_on, notes, completed_at, created_by,
      milestone_id, criterion, check_key
    ) values (
      btrim(p_title), p_area, p_status, p_priority, p_owner, p_due_on,
      nullif(btrim(p_notes), ''),
      case when p_status = 'done' then now() end,
      (select auth.uid()),
      p_milestone_id, coalesce(p_criterion, false), nullif(p_check_key, '')
    )
    returning * into v_after;
  else
    select * into v_before from internal.control_tasks t where t.id = p_id for update;
    if not found then
      raise exception 'unknown_record' using errcode = '22023';
    end if;
    update internal.control_tasks t
    set title = btrim(p_title),
        area = p_area,
        status = p_status,
        priority = p_priority,
        owner = p_owner,
        due_on = p_due_on,
        notes = nullif(btrim(p_notes), ''),
        completed_at = case
          when p_status <> 'done' then null
          else coalesce(v_before.completed_at, now())
        end,
        milestone_id = p_milestone_id,
        criterion = coalesce(p_criterion, false),
        check_key = nullif(p_check_key, '')
    where t.id = p_id
    returning * into v_after;
  end if;

  insert into public.audit_log (actor_id, action, entity, entity_id, after)
  values ((select auth.uid()),
          case when p_id is null then 'control.task_created' else 'control.task_updated' end,
          'control_task', v_after.id::text,
          jsonb_build_object('title', v_after.title, 'status', v_after.status));
  return v_after.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Datos para las comprobaciones de la apertura (solo lectura, sin datos
-- personales)
-- ---------------------------------------------------------------------------

create function public.admin_control_opening_facts()
returns table (
  published_variants integer,
  weighted_variants integer,
  max_weight_g integer,
  peninsula_active boolean,
  peninsula_services integer,
  stale_unpaid_orders integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business_control();
  return query
    select
      (select count(*)::integer
       from public.product_variants v
       join public.products p on p.id = v.product_id
       where p.status = 'published' and v.active),
      (select count(*)::integer
       from public.product_variants v
       join public.products p on p.id = v.product_id
       where p.status = 'published' and v.active and v.shipping_weight_g is not null),
      (select s.max_weight_g from public.shipping_settings s limit 1),
      coalesce((select r.active from public.shipping_rates r where r.zone = 'peninsula'), false),
      (select count(*)::integer from public.shipping_services s
       where s.active and 'peninsula' = any (s.zones)),
      (select count(*)::integer from public.orders o
       where o.status = 'pending_payment' and o.created_at < now() - interval '24 hours');
end;
$$;

-- ---------------------------------------------------------------------------
-- Actividad reciente del control (tareas e hitos), de la más reciente a la
-- más antigua. Solo el título y el estado que ya guarda la auditoría.
-- ---------------------------------------------------------------------------

create function public.admin_control_activity(p_limit integer default 30)
returns table (
  id bigint,
  action text,
  entity text,
  entity_id text,
  title text,
  status text,
  at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business_control();
  return query
    select a.id, a.action, a.entity, a.entity_id,
           coalesce(a.after ->> 'title', a.before ->> 'title'),
           a.after ->> 'status',
           a.at
    from public.audit_log a
    where a.entity in ('control_task', 'control_milestone')
      and a.action like 'control.%'
    order by a.id desc
    limit least(greatest(coalesce(p_limit, 30), 1), 200);
end;
$$;

-- ---------------------------------------------------------------------------
-- Copia diaria: los hitos, antes que las tareas que los referencian
-- ---------------------------------------------------------------------------

create or replace function private.control_export_tables()
returns table (schema_name text, table_name text, sort_order integer)
language sql
stable
set search_path = ''
as $f$
  select split_part(w.qualified, '.', 1), split_part(w.qualified, '.', 2), w.n::integer
  from unnest(array[
    'public.permissions',
    'public.role_permissions',
    'public.staff_members',
    'public.stock_locations',
    'public.stock_watch_settings',
    'public.shipping_rates',
    'public.shipping_settings',
    'public.shipping_services',
    'public.discount_batches',
    'public.discount_codes',
    'public.discount_code_recipients',
    'public.brands',
    'public.promotions',
    'public.products',
    'public.product_sources',
    'public.product_translations',
    'public.product_variants',
    'public.product_media',
    'public.product_scent_profiles',
    'public.inventory_levels',
    'public.inventory_movements',
    'public.store_sales',
    'public.store_sale_lines',
    'public.customer_accounts',
    'public.orders',
    'public.order_lines',
    'public.order_contacts',
    'public.order_payment_attempts',
    'public.order_payments',
    'public.order_events',
    'public.order_emails',
    'public.order_refunds',
    'public.shipment_pickups',
    'public.shipments',
    'public.shipment_events',
    'public.conversations',
    'public.conversation_contacts',
    'public.conversation_messages',
    'public.message_emails',
    'public.message_templates',
    'public.store_content',
    'public.newsletter_subscribers',
    'public.daily_reports',
    'public.audit_log',
    'public.assistant_usage',
    'public.assistant_commands',
    'internal.price_change_log',
    'internal.variant_cost_records',
    'internal.suppliers',
    'internal.supplier_variants',
    'internal.purchase_orders',
    'internal.purchase_order_lines',
    'internal.purchase_receipts',
    'internal.purchase_receipt_lines',
    'internal.shipping_service_rates',
    'internal.shipment_costs',
    'internal.control_milestones',
    'internal.control_tasks',
    'internal.control_costs',
    'internal.control_deliveries',
    'internal.control_owners',
    'internal.control_backups',
    'internal.product_attention_daily',
    'private.store_documents',
    'private.store_revisions',
    'private.conversation_reply_tokens'
  ]) with ordinality as w(qualified, n)
  where to_regclass(w.qualified) is not null;
$f$;

-- ---------------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------------

revoke execute on function
  public.admin_control_milestones(),
  public.admin_control_save_milestone(uuid, text, text, date, integer, boolean, boolean),
  public.admin_control_delete_milestone(uuid),
  public.admin_control_tasks(),
  public.admin_control_save_task(uuid, text, text, text, text, text, date, text, uuid, boolean, text),
  public.admin_control_opening_facts(),
  public.admin_control_activity(integer)
  from public, anon;
grant execute on function
  public.admin_control_milestones(),
  public.admin_control_save_milestone(uuid, text, text, date, integer, boolean, boolean),
  public.admin_control_delete_milestone(uuid),
  public.admin_control_tasks(),
  public.admin_control_save_task(uuid, text, text, text, text, text, date, text, uuid, boolean, text),
  public.admin_control_opening_facts(),
  public.admin_control_activity(integer)
  to authenticated;
