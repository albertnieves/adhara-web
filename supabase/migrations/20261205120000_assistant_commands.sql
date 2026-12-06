-- Ayudante del panel sin IA de pago (DECISIONS §201): historial de órdenes.
-- Quién escribió qué, qué entendió el ayudante y qué ejecutó. Sirve para el
-- historial propio, para deshacer la última acción y para la consola del
-- titular (frases no entendidas). Solo inserción; sin costes ni importes.
create table public.assistant_commands (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  text text not null check (char_length(text) between 1 and 500),
  intent text not null check (char_length(intent) between 1 and 40),
  status text not null check (
    status in ('answered', 'previewed', 'executed', 'failed', 'not_understood')
  ),
  payload jsonb not null default '{}' check (pg_column_size(payload) <= 65536),
  undoes_id bigint references public.assistant_commands (id),
  created_at timestamptz not null default now()
);
create index assistant_commands_user_created_idx
  on public.assistant_commands (user_id, created_at desc);
create index assistant_commands_undoes_idx
  on public.assistant_commands (undoes_id)
  where undoes_id is not null;

create trigger assistant_commands_append_only
  before update or delete on public.assistant_commands
  for each row execute function private.reject_mutation();

alter table public.assistant_commands enable row level security;
revoke all on public.assistant_commands from anon;
revoke update, delete, truncate on public.assistant_commands from authenticated;

create policy "cada persona registra sus órdenes al ayudante" on public.assistant_commands
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.has_permission('agent.use'))
    -- Toda escritura del personal exige MFA, como en el resto del panel.
    and (select private.current_aal()) = 'aal2'
  );

create policy "cada persona ve sus órdenes; staff.manage todas" on public.assistant_commands
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.has_permission('staff.manage'))
  );

-- Copia diaria: el historial del ayudante, después del registro de uso.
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
