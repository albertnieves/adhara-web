-- Cosmética coreana y japonesa (DECISIONS §209). Los productos comparten
-- tabla con los perfumes: formatos, precios, existencias, pedidos y envíos no
-- cambian. Aditiva: todo lo que ya existe queda como «perfume».
-- Los valores son los de src/modules/catalog/domain/cosmetics.ts.

alter table public.products
  add column category text not null default 'perfume'
    check (category in ('perfume', 'cosmetic')),
  add column origin text check (origin in ('korea', 'japan')),
  add column cosmetic_type text check (cosmetic_type in (
    'cleanser', 'exfoliant', 'toner', 'essence', 'serum', 'mask', 'eye_care',
    'moisturizer', 'sunscreen', 'lip_care', 'makeup', 'body', 'hair', 'set'
  )),
  add column skin_types text[] not null default '{}'
    constraint products_skin_types_known check (skin_types <@ array[
      'all', 'dry', 'oily', 'combination', 'sensitive', 'mature'
    ]),
  -- Lista INCI tal como viene en el envase.
  add column ingredients text check (char_length(ingredients) <= 6000),
  -- Meses de uso una vez abierto (PAO, el tarro abierto del envase).
  add column pao_months smallint check (pao_months between 1 and 60),
  -- Persona responsable en la UE (nombre y dirección), como en el envase.
  add column responsible_person text check (char_length(responsible_person) <= 500),
  add constraint products_category_fields check (
    case category
      when 'perfume' then
        origin is null and cosmetic_type is null and skin_types = '{}'
        and ingredients is null and pao_months is null
        and responsible_person is null
      else concentration is null and unboxing_scene is null
    end
  );

comment on column public.products.category is
  'Sección de la tienda: perfume o cosmetic.';

-- Modo de empleo y advertencias del envase, por idioma. Van con los demás
-- textos: misma tabla, mismas políticas y misma auditoría.
alter table public.product_translations
  add column usage text check (char_length(usage) <= 4000),
  add column warnings text check (char_length(warnings) <= 4000);

-- Publicar una cosmética exige, además del formato con PVP, saber dónde
-- colocarla (país y tipo) y lo que el Reglamento (CE) 1223/2009 pide que el
-- comprador tenga a la vista: ingredientes, persona responsable, modo de empleo
-- y advertencias, copiados del envase, y la procedencia de los datos.
--
-- Lo que vive en otras tablas se lee sin depender de las políticas de quien
-- publica: el permiso ya lo comprueba enforce_product_publication().
create function private.cosmetic_texts_ready(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from public.product_translations t
      where t.product_id = p_product_id and t.locale = 'es'
        and nullif(btrim(t.description), '') is not null
        and nullif(btrim(t.usage), '') is not null
        and nullif(btrim(t.warnings), '') is not null
    )
    and exists (
      select 1 from public.product_sources s where s.product_id = p_product_id
    );
$$;
revoke all on function private.cosmetic_texts_ready(uuid) from public;
grant execute on function private.cosmetic_texts_ready(uuid)
  to authenticated, service_role;

-- Se comprueba en cada cambio: una publicada no puede quedarse sin sus datos.
create function private.enforce_cosmetic_publication()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and new.category = 'cosmetic'
     and (new.origin is null or new.cosmetic_type is null
          or nullif(btrim(new.ingredients), '') is null
          or nullif(btrim(new.responsible_person), '') is null
          or not private.cosmetic_texts_ready(new.id)) then
    raise exception 'publish_requires_cosmetic_data' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger products_cosmetic_publication
  before insert or update on public.products
  for each row execute function private.enforce_cosmetic_publication();

-- Lo mismo desde los textos: no se borran los obligatorios de una publicada.
-- Al eliminar el producto en cascada, su fila ya no está y no se comprueba.
create function private.keep_cosmetic_texts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
      select 1 from public.products p
      where p.id = old.product_id and p.category = 'cosmetic'
        and p.status = 'published'
    )
    and not private.cosmetic_texts_ready(old.product_id) then
    raise exception 'publish_requires_cosmetic_data' using errcode = '23514';
  end if;
  return null;
end;
$$;
revoke all on function private.keep_cosmetic_texts() from public;

create trigger product_translations_cosmetic_texts
  after update or delete on public.product_translations
  for each row execute function private.keep_cosmetic_texts();
create trigger product_sources_cosmetic_source
  after update or delete on public.product_sources
  for each row execute function private.keep_cosmetic_texts();

-- Calidad de los datos (consola): la misma función de 20261017120000; solo
-- cambia que una cosmética no tiene perfil olfativo que echar en falta.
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
      select p.id as pid, p.status, p.category, ps.source_ref, b.name || ' · ' || p.name as plabel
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
      where p.status = 'published' and p.category = 'perfume'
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
