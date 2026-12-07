-- Cosmética coreana y japonesa (DECISIONS §202; diseño en
-- docs/superpowers/specs/2026-12-07-cosmetica-integrada-design.md).
--
-- Un cosmético es un producto más (products.kind = 'cosmetic'): reutiliza
-- marcas, formatos con PVP, inventario, imágenes, cesta, pedidos y envíos.
-- Lo propio de la cosmética vive en dos tablas:
--   - product_cosmetic_details: categoría, paso de la rutina, origen (Corea o
--     Japón), tipos de piel, meses tras abrir, INCI y persona responsable.
--   - product_cosmetic_translations: textura, para qué sirve, cómo se usa y
--     advertencias en es, ca y en.
-- Un cosmético solo se publica con INCI, responsable, procedencia
-- (product_sources) y los textos en español de uso, finalidad y
-- advertencias: son la información que el Reglamento (CE) 1223/2009 pide al
-- distribuidor que tenga a la vista del comprador. Nunca se inventan
-- (CLAUDE.md, «Datos de producto»).

-- ---------------------------------------------------------------------------
-- 1. Tipo de producto
-- ---------------------------------------------------------------------------

alter table public.products
  add column kind text not null default 'perfume'
    constraint products_kind_known check (kind in ('perfume', 'cosmetic'));

-- Concentración, público y escena 3D son solo de perfumería.
alter table public.products
  add constraint products_cosmetic_without_perfume_fields check (
    kind = 'perfume'
    or (concentration is null and audience is null and unboxing_scene is null)
  );

create index products_kind_status_idx on public.products (kind, status, position);

-- El tipo se elige al crear el producto y no cambia: sus datos, su ruta y su
-- sitio en la tienda dependen de él.
create function private.keep_product_kind()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind is distinct from old.kind then
    raise exception 'kind_is_immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger products_kind_immutable
  before update of kind on public.products
  for each row execute function private.keep_product_kind();

-- ---------------------------------------------------------------------------
-- 2. Datos y textos de cosmética
-- ---------------------------------------------------------------------------

create table public.product_cosmetic_details (
  product_id uuid primary key references public.products (id) on delete cascade,
  category text not null check (category in (
    'cleanser', 'toner', 'essence_serum', 'cream', 'sunscreen', 'mask', 'lip', 'eye',
    'other'
  )),
  -- 1 limpiar, 2 tonificar, 3 tratar, 4 hidratar, 5 proteger; null = fuera de
  -- la rutina (labios, mascarillas puntuales…).
  routine_step smallint check (routine_step between 1 and 5),
  origin_country text not null check (origin_country in ('KR', 'JP')),
  -- Vacío = la fuente no lo concreta (vale para todo tipo de piel).
  skin_types text[] not null default '{}' check (skin_types <@ array[
    'normal', 'dry', 'oily', 'combination', 'sensitive', 'dull'
  ]),
  -- Período después de abrir (PAO), en meses.
  pao_months smallint check (pao_months between 1 and 60),
  -- Lista de ingredientes tal como la da el envase o el distribuidor.
  inci text check (char_length(inci) <= 8000),
  -- Persona responsable en la UE (nombre y dirección), del envase.
  responsible_person text check (char_length(responsible_person) <= 500),
  updated_at timestamptz not null default now()
);

create table public.product_cosmetic_translations (
  product_id uuid not null references public.products (id) on delete cascade,
  locale text not null check (locale in ('es', 'ca', 'en')),
  texture text check (char_length(texture) <= 200),
  purpose text check (char_length(purpose) <= 4000),
  usage text check (char_length(usage) <= 4000),
  warnings text check (char_length(warnings) <= 4000),
  updated_at timestamptz not null default now(),
  primary key (product_id, locale)
);

-- Datos y textos de cosmética solo en productos de tipo cosmetic.
create function private.guard_cosmetic_data()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.products p
    where p.id = new.product_id and p.kind = 'cosmetic'
  ) then
    raise exception 'cosmetic_data_requires_cosmetic' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_cosmetic_data() from public;

create trigger product_cosmetic_details_kind
  before insert or update of product_id on public.product_cosmetic_details
  for each row execute function private.guard_cosmetic_data();
create trigger product_cosmetic_translations_kind
  before insert or update of product_id on public.product_cosmetic_translations
  for each row execute function private.guard_cosmetic_data();

create trigger product_cosmetic_details_updated_at
  before update on public.product_cosmetic_details
  for each row execute function private.set_updated_at();
create trigger product_cosmetic_translations_updated_at
  before update on public.product_cosmetic_translations
  for each row execute function private.set_updated_at();

create trigger audit_cosmetic_details
  after insert or update or delete on public.product_cosmetic_details
  for each row execute function private.audit_catalog_change();
create trigger audit_cosmetic_translations
  after insert or update or delete on public.product_cosmetic_translations
  for each row execute function private.audit_catalog_change();

alter table public.product_cosmetic_details enable row level security;
alter table public.product_cosmetic_translations enable row level security;

revoke all on public.product_cosmetic_details, public.product_cosmetic_translations
  from anon;
grant select on public.product_cosmetic_details, public.product_cosmetic_translations
  to anon;
revoke truncate on public.product_cosmetic_details, public.product_cosmetic_translations
  from authenticated;

create policy "público lee datos de cosméticos publicados"
  on public.product_cosmetic_details
  for select to anon
  using (exists (
    select 1 from public.products p
    where p.id = product_cosmetic_details.product_id and p.status = 'published'
  ));
create policy "usuarios leen datos publicados; personal todos"
  on public.product_cosmetic_details
  for select to authenticated
  using (
    (select private.is_staff())
    or exists (
      select 1 from public.products p
      where p.id = product_cosmetic_details.product_id and p.status = 'published'
    )
  );
create policy "catalog.edit escribe datos de cosmética (alta)"
  on public.product_cosmetic_details
  for insert to authenticated
  with check ((select private.has_permission('catalog.edit')));
create policy "catalog.edit escribe datos de cosmética (cambio)"
  on public.product_cosmetic_details
  for update to authenticated
  using ((select private.has_permission('catalog.edit')))
  with check ((select private.has_permission('catalog.edit')));
create policy "catalog.edit escribe datos de cosmética (baja)"
  on public.product_cosmetic_details
  for delete to authenticated
  using ((select private.has_permission('catalog.edit')));

create policy "público lee textos de cosméticos publicados"
  on public.product_cosmetic_translations
  for select to anon
  using (exists (
    select 1 from public.products p
    where p.id = product_cosmetic_translations.product_id and p.status = 'published'
  ));
create policy "usuarios leen textos de cosmética publicados; personal todos"
  on public.product_cosmetic_translations
  for select to authenticated
  using (
    (select private.is_staff())
    or exists (
      select 1 from public.products p
      where p.id = product_cosmetic_translations.product_id and p.status = 'published'
    )
  );
create policy "catalog.edit o content.edit escribe textos de cosmética (alta)"
  on public.product_cosmetic_translations
  for insert to authenticated
  with check ((select private.has_permission('catalog.edit'))
              or (select private.has_permission('content.edit')));
create policy "catalog.edit o content.edit escribe textos de cosmética (cambio)"
  on public.product_cosmetic_translations
  for update to authenticated
  using ((select private.has_permission('catalog.edit'))
         or (select private.has_permission('content.edit')))
  with check ((select private.has_permission('catalog.edit'))
              or (select private.has_permission('content.edit')));
create policy "catalog.edit o content.edit escribe textos de cosmética (baja)"
  on public.product_cosmetic_translations
  for delete to authenticated
  using ((select private.has_permission('catalog.edit'))
         or (select private.has_permission('content.edit')));

-- ---------------------------------------------------------------------------
-- 3. Regla de publicación
-- ---------------------------------------------------------------------------

-- Lee la procedencia (solo personal) sin depender de las políticas de quien
-- publica: el permiso para publicar ya lo comprueba la regla.
create function private.cosmetic_ready_to_publish(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from public.product_cosmetic_details d
      where d.product_id = p_product_id
        and nullif(btrim(d.inci), '') is not null
        and nullif(btrim(d.responsible_person), '') is not null
    )
    and exists (
      select 1 from public.product_sources s where s.product_id = p_product_id
    )
    and exists (
      select 1 from public.product_cosmetic_translations t
      where t.product_id = p_product_id and t.locale = 'es'
        and nullif(btrim(t.purpose), '') is not null
        and nullif(btrim(t.usage), '') is not null
        and nullif(btrim(t.warnings), '') is not null
    );
$$;
revoke all on function private.cosmetic_ready_to_publish(uuid) from public;
grant execute on function private.cosmetic_ready_to_publish(uuid) to authenticated;

create or replace function private.enforce_product_publication()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published'
     and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    if current_user in ('anon', 'authenticated')
       and not private.has_permission('catalog.publish') then
      raise exception 'forbidden_publish' using errcode = '42501';
    end if;
    if not exists (
      select 1
      from public.product_variants v
      where v.product_id = new.id and v.active and v.retail_price_cents is not null
    ) then
      raise exception 'publish_requires_priced_variant' using errcode = '23514';
    end if;
    if new.kind = 'cosmetic' and not private.cosmetic_ready_to_publish(new.id) then
      raise exception 'publish_requires_cosmetic_details' using errcode = '23514';
    end if;
    new.published_at := coalesce(new.published_at, now());
  end if;
  if new.status <> 'published' and tg_op = 'UPDATE' and old.status = 'published'
     and current_user in ('anon', 'authenticated')
     and not private.has_permission('catalog.publish') then
    raise exception 'forbidden_publish' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Calidad de datos: el perfil olfativo solo se pide a los perfumes
-- ---------------------------------------------------------------------------

create or replace function public.admin_control_data_quality()
returns table (
  check_key text,
  severity text,
  product_id uuid,
  variant_id uuid,
  label text,
  detail text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_business_control();
  return query
    with prod as (
      select p.id as pid, p.kind, p.status, ps.source_ref,
             b.name || ' · ' || p.name as plabel
      from public.products p
      join public.brands b on b.id = p.brand_id
      left join public.product_sources ps on ps.product_id = p.id
    ),
    var as (
      select v.id as vid, v.product_id as pid, v.active, v.sku,
             nullif(btrim(v.ean), '') as ean, v.retail_price_cents as price, x.status,
             x.plabel || ' · ' || coalesce(nullif(btrim(v.label), ''), v.size_ml || ' ml', '—')
               as vlabel
      from public.product_variants v
      join prod x on x.pid = v.product_id
    ),
    main_media as (
      select distinct on (m.product_id) m.product_id as pid, m.provisional, m.origin
      from public.product_media m
      order by m.product_id, (m.role = 'hero') desc, m.position, m.created_at, m.id
    ),
    ledger as (
      select coalesce(l.variant_id, mv.variant_id) as vid,
             coalesce(l.location_id, mv.location_id) as lid,
             coalesce(l.on_hand, 0)::bigint as on_hand,
             coalesce(l.reserved, 0)::bigint as reserved,
             coalesce(mv.on_hand, 0)::bigint as moved_on_hand,
             coalesce(mv.reserved, 0)::bigint as moved_reserved
      from public.inventory_levels l
      full join (
        select m.variant_id, m.location_id,
               sum(m.delta_on_hand) as on_hand, sum(m.delta_reserved) as reserved
        from public.inventory_movements m
        group by m.variant_id, m.location_id
      ) mv on mv.variant_id = l.variant_id and mv.location_id = l.location_id
    ),
    found as (
      select 'variant_without_price'::text as k, 'high'::text as s, v.pid, v.vid,
             v.vlabel as lbl, 'Formato activo sin PVP'::text as d
      from var v
      where v.status = 'published' and v.active and v.price is null
      union all
      select 'variant_without_cost', 'medium', v.pid, v.vid, v.vlabel,
             'Sin ningún coste registrado'
      from var v
      where v.status <> 'archived' and v.active
        and not exists (
          select 1 from internal.variant_cost_records c where c.variant_id = v.vid)
      union all
      select 'product_without_image', 'high', p.pid, null, p.plabel, 'Sin ninguna imagen'
      from prod p
      where p.status = 'published'
        and not exists (select 1 from main_media mm where mm.pid = p.pid)
      union all
      select 'provisional_image', 'low', p.pid, null, p.plabel,
             'Imagen principal provisional: ' || case mm.origin
               when 'own_photo' then 'foto propia'
               when 'catalog_pdf' then 'catálogo PDF'
               when 'brand_official' then 'imagen oficial de la marca'
               when 'generated_draft' then 'borrador generado'
               else mm.origin
             end
      from prod p
      join main_media mm on mm.pid = p.pid
      where p.status = 'published' and mm.provisional
      union all
      select 'product_without_scent', 'low', p.pid, null, p.plabel,
             case when sp.product_id is null then 'Sin perfil olfativo'
                  else 'Perfil olfativo sin notas ni familias' end
      from prod p
      left join public.product_scent_profiles sp on sp.product_id = p.pid
      where p.status = 'published' and p.kind = 'perfume'
        and (sp.product_id is null
             or cardinality(sp.top_notes) + cardinality(sp.heart_notes)
                + cardinality(sp.base_notes) + cardinality(sp.key_notes)
                + cardinality(sp.families) = 0)
      union all
      select 'missing_translation', 'medium', p.pid, null, p.plabel,
             'Falta el texto en: ' || string_agg(loc.code, ', ' order by loc.n)
      from prod p
      cross join unnest(array['es', 'ca', 'en']) with ordinality as loc(code, n)
      where p.status = 'published'
        and not exists (
          select 1 from public.product_translations t
          where t.product_id = p.pid and t.locale = loc.code
            and (nullif(btrim(t.tagline), '') is not null
                 or nullif(btrim(t.description), '') is not null))
      group by p.pid, p.plabel
      union all
      select 'stock_mismatch', 'high', v.pid, v.vid, v.vlabel,
             format('%s: %s en existencias y %s según los movimientos',
                    sl.name, g.on_hand, g.moved_on_hand)
             || case when g.reserved <> g.moved_reserved
                     then format('; %s reservadas y %s según los movimientos',
                                 g.reserved, g.moved_reserved)
                     else '' end
      from ledger g
      join var v on v.vid = g.vid
      join public.stock_locations sl on sl.id = g.lid
      where g.on_hand <> g.moved_on_hand or g.reserved <> g.moved_reserved
      union all
      select 'draft_with_stock', 'medium', v.pid, v.vid, v.vlabel,
             format('%s uds en existencias', st.units)
      from var v
      join (
        select l.variant_id, sum(l.on_hand)::bigint as units
        from public.inventory_levels l
        group by l.variant_id
      ) st on st.variant_id = v.vid
      where v.status = 'draft' and st.units > 0
      union all
      select 'variant_without_sku', 'low', v.pid, v.vid, v.vlabel, 'Formato activo sin SKU'
      from var v
      where v.status = 'published' and v.active and nullif(btrim(v.sku), '') is null
      union all
      select 'duplicate_ean', 'medium', e.pid, e.vid, e.vlabel,
             format('EAN %s en %s formatos', e.ean, e.copies)
      from (
        select v.pid, v.vid, v.vlabel, v.ean, count(*) over (partition by v.ean) as copies
        from var v
        where v.ean is not null
      ) e
      where e.copies > 1
      union all
      select 'source_to_review', 'low', p.pid, null, p.plabel, left(p.source_ref, 300)
      from prod p
      where p.status <> 'archived' and p.source_ref ilike '%por revisar%'
    )
    select f.k, f.s, f.pid, f.vid, f.lbl, f.d
    from found f
    order by case f.s when 'high' then 1 when 'medium' then 2 else 3 end,
             f.k, f.lbl, f.vid nulls first, f.d;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Copia diaria: datos y textos de cosmética tras los perfiles olfativos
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
    'public.product_cosmetic_details',
    'public.product_cosmetic_translations',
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
