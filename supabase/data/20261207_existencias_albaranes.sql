-- Carga de datos (no migración): existencias de apertura a 07/12/2026, a petición del
-- titular, desde las fotos de sus documentos de compra («estos son todos los albaranes de los
-- productos que tenemos en stock»; lo anterior era de prueba). DECISIONS §202.
-- · Documentos: factura proforma 2937 de Orient Fragance (29/09, es el presupuesto 05556),
--   presupuestos 05577 a 05582 de Orient Fragance (01/10) y albarán 610220016 (22/10, pág. 1
--   de 2; la pág. 2 no está en las fotos). Decidido con el titular: son compras aparte y se
--   suman. Los 4 lotes de la factura 2937 no entran: el documento no dice qué contienen.
-- · Sustituye a la carga del 13/11 (§194): todas las existencias pasan a ser las de los
--   documentos y lo que no sale en ellos queda a cero. Un STOCKTAKE_ADJUSTMENT por formato que
--   cambia, sin actor, con la referencia albaranes-2026-12-07. El catálogo no se borra: lo
--   publicado sigue publicado (sin unidades sale como «Agotado»).
-- · Perfumes nuevos: en borrador, sin PVP ni foto, con la línea del documento como
--   procedencia. Marca, nombre y volumen, solo los del documento.
-- · Los costes no van al repositorio: se registran aparte en internal.variant_cost_records.
-- Idempotente. En una sola transacción.

begin;

insert into public.brands (slug, name) values ('sapil', 'Sapil'), ('grandeur', 'Grandeur')
on conflict (slug) do nothing;

create temporary table _nuevos (slug text, brand text, name text, conc text, src text) on commit drop;
insert into _nuevos values
  ('mykonos-inception', 'mykonos', 'Inception', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 2937 «INCEPTION 50 ML - MYKONOS» 2 uds'),
  ('afnan-9pm', 'afnan', '9PM', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 2937 «9PM 100ML - AFNAN» 2 uds'),
  ('afnan-9am', 'afnan', '9AM', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 2937 «9 AM 100ML - AFNAN» 2 uds'),
  ('sapil-elixir-fusion', 'sapil', 'Elixir Fusion', 'EDP', 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «ELIXIR FUSION 1605 100ML EDP - SAPIL» 2 uds'),
  ('sapil-ombre-smoky-quartz', 'sapil', 'Ombre Smoky Quartz', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «OMBRE SMOKY QUARTZ 1603 100ML - SAPIL» 2 uds'),
  ('swiss-arabian-walaa', 'swiss-arabian', 'Walaa', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «WALAA 50 ML - SWISS ARABIAN» 1 uds'),
  ('swiss-arabian-hawa', 'swiss-arabian', 'Hawa', 'EDP', 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «HAWA 1080 50ML EDP SA - SWISS ARABIAN» 1 uds'),
  ('shumoukh-al-ghutra', 'swiss-arabian', 'Shumoukh Al Ghutra', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «SHUMOUKH AL GHUTRA 100 ML - SWISS ARABIAN» 1 uds'),
  ('intense-pride', 'swiss-arabian', 'Intense Pride', 'EDP', 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «INTENSE PRIDE 1070 100ML EDP SA - SWISS ARABIAN» 1 uds'),
  ('arabiyat-prestige-uhud', 'arabiyat-prestige', 'Uhud', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «UHUD 100ML - ARABIYAT PRESTIGE» 2 uds'),
  ('arabiyat-prestige-swar-seduire', 'arabiyat-prestige', 'Swar Seduire', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «SWAR SEDUIRE - 100ML - ARABIYAT PRESTIGE» 2 uds'),
  ('arabiyat-prestige-fahad-regal', 'arabiyat-prestige', 'Fahad Regal', 'EDP', 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «FAHAD REGAL EDP 100ML - ARABIYAT PRESTIGE» 2 uds'),
  ('arabiyat-prestige-asha-a-mauve', 'arabiyat-prestige', 'Asha''a Mauve', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «ASHA''A MAUVE - 110ML - ARABIYAT PRESTIGE» 2 uds'),
  ('afnan-kiaana-angel', 'afnan', 'Kiaana Angel', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «KIAANA ANGEL W 100ML - AFNAN» 2 uds'),
  ('kayaan-intense', 'armaf', 'Kayaan Intense', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «KAYAAN INTENSE - 100ML - ARMAF» 2 uds'),
  ('ministry-of-gourmand-creamy-biscuit', 'paris-corner', 'Ministry of Gourmand Creamy Biscuit', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «MINISTRY OF GOURMAND CREAMY BISCUIT 100ml - PARIS CORNER» 2 uds'),
  ('ophidian-sweet-surrender', 'paris-corner', 'Ophidian Sweet Surrender', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05580 «OPHIDIAN SWEET SURRENDER 100ml - PARIS CORNER» 2 uds'),
  ('al-haramain-loulou-love', 'al-haramain', 'Loulou Love', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05582 «LOULOU LOVE 100ML - AL HARAMAIN» 2 uds'),
  ('al-haramain-loulou-rose', 'al-haramain', 'Loulou Rose', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05582 «LOULOU ROSE 100ML - AL HARAMAIN» 2 uds'),
  ('tubbees-dream-treats', 'grandeur', 'Tubbees Dream Treats', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05582 «TUBBEES DREAM TREATS 50ML - GRANDEUR» 2 uds'),
  ('tubbees-pink-sugar', 'grandeur', 'Tubbees Pink Sugar', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05582 «TUBBEES PINK SUGAR 50ML - GRANDEUR» 2 uds'),
  ('tubbees-cotton-candy', 'grandeur', 'Tubbees Cotton Candy', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05582 «TUBBEES COTTON CANDY 50ML - GRANDEUR» 2 uds'),
  ('tubbees-candy-pop', 'grandeur', 'Tubbees Candy Pop', null, 'Documento de compra (fotos entregadas el 07/12/2026) · 05582 «TUBBEES CANDY POP 50ML - GRANDEUR» 2 uds');

insert into public.products (id, brand_id, slug, name, concentration, position)
select extensions.uuid_generate_v5('6ba7b811-9dad-11d1-80b4-00c04fd430c8'::uuid, 'atelier:product:' || n.slug),
       b.id, n.slug, n.name, n.conc, 6000
from _nuevos n join public.brands b on b.slug = n.brand
on conflict (slug) do nothing;

insert into public.product_sources (product_id, source_ref)
select p.id, left(n.src, 2000)
from _nuevos n join public.products p on p.slug = n.slug
on conflict (product_id) do nothing;

-- Existencias por formato (perfume, ml, etiqueta, unidades, EAN legible si faltaba).
create temporary table _stock (slug text, ml integer, label text, units integer, ean text,
  variant_id uuid) on commit drop;
insert into _stock (slug, ml, label, units, ean) values
  ('bujairami-hectic', 100, null, 3, null),
  ('bujairami-mad-love', 100, null, 3, null),
  ('mykonos-conquer', 100, null, 3, null),
  ('mykonos-inception', 50, null, 2, null),
  ('ladour-bakhour', 200, null, 3, null),
  ('rayhaan-obsidian', 100, null, 3, null),
  ('rayhaan-tropical-vibe', 100, null, 3, null),
  ('rayhaan-terra', 100, null, 6, null),
  ('rayhaan-nava-sol', 100, null, 3, null),
  ('rayhaan-cedrus-blanc', 100, null, 3, null),
  ('rayhaan-crimson', 100, null, 3, null),
  ('rayhaan-pharaoh', 100, null, 3, null),
  ('rayhaan-aloha', 100, null, 3, null),
  ('rayhaan-tonquin-giza', 100, null, 3, null),
  ('freeze-in-flames', 100, null, 3, null),
  ('afnan-9pm', 100, null, 2, null),
  ('afnan-9am-pour-femme-rosa', 100, null, 3, null),
  ('afnan-9am', 100, null, 2, null),
  ('afnan-9pm-elixir', 100, null, 3, null),
  ('vulcan-sable', 100, null, 2, null),
  ('vulcan-baie', 100, null, 3, null),
  ('bharara-king', 100, null, 4, null),
  ('bharara-queen', 100, null, 3, null),
  ('bharara-double-bleu', 100, null, 3, null),
  ('pharaoh-ramesses-i', 100, null, 3, null),
  ('pharaoh-ramesses-ii', 100, null, 1, null),
  ('bharara-the-collection', null, 'Set 7 × 10 ml', 3, null),
  ('bharara-niche', 100, null, 3, null),
  ('champagne-black', 100, null, 3, null),
  ('champagne-blue', 100, null, 3, null),
  ('champagne-pink', 100, null, 3, null),
  ('game-of-spades-blind-bid', 100, null, 1, null),
  ('game-of-spades-queen', 100, null, 3, null),
  ('reef-33', 100, null, 3, null),
  ('reef-33-white', 100, null, 3, null),
  ('reef-19', 100, null, 3, null),
  ('club-de-nuit-intense', 105, null, 3, null),
  ('club-de-nuit-untold', 105, null, 3, null),
  ('club-de-nuit-iconic', 105, null, 3, null),
  ('club-de-nuit-sillage', 105, null, 3, null),
  ('club-de-nuit-maleka', 105, null, 3, null),
  ('club-de-nuit-white-imperiale', 105, null, 3, null),
  ('club-de-nuit-milestone', 105, null, 3, null),
  ('odyssey-mandarin-sky', 100, null, 3, null),
  ('odyssey-artisto', 100, null, 3, null),
  ('odyssey-mandarin-sky-vintage-edition', 100, null, 3, null),
  ('odyssey-mega', 100, null, 3, null),
  ('odyssey-limoni', 100, null, 3, null),
  ('odyssey-candee', 100, null, 3, null),
  ('odyssey-revolution-ultra-edition', 100, null, 3, null),
  ('odyssey-toffee-coffee', 100, null, 3, null),
  ('voux-turquoise', 100, null, 3, null),
  ('yara-moi', 100, null, 3, null),
  ('yara-elixir', 100, null, 3, null),
  ('yara-aceite-concentrado', 20, null, 3, null),
  ('yara-moi-aceite-concentrado', 20, null, 3, null),
  ('yara-tous-aceite-concentrado', 20, null, 3, null),
  ('asad-bourbon', 100, null, 3, null),
  ('asad-elixir', 100, null, 7, null),
  ('risk-comete', 150, null, 3, null),
  ('glitch', 150, null, 3, null),
  ('miss-sakura', 200, null, 3, null),
  ('miss-arrogate', 200, null, 3, null),
  ('little-garden', null, 'Set 5 × 10 ml', 3, null),
  ('queen-rose', 200, null, 3, null),
  ('blue-laverne-7am-pack', 200, null, 3, null),
  ('rayhaan-aquatica', 100, null, 1, null),
  ('rayhaan-italia', 100, null, 1, null),
  ('rayhaan-elixir', 100, null, 4, null),
  ('casablanca', 100, null, 1, null),
  ('jasmine-and-honey', 100, null, 1, null),
  ('shaghaf-amber-infusion', 75, null, 1, null),
  ('pack-sense-bolso-georgina', null, 'Formato por confirmar', 1, null),
  ('arsh-extrait', 100, null, 1, null),
  ('rose-and-patchouli', 100, null, 2, null),
  ('arabiyat-prestige-asha-a-blanc', 110, null, 2, null),
  ('arabiyat-prestige-ramad-oriental', 100, null, 2, null),
  ('arabiyat-prestige-la-di-da-for-her', 100, null, 2, null),
  ('al-absar-shahoor-elixir', 100, null, 2, null),
  ('al-absar-samaa-perfume', 100, null, 2, null),
  ('sapil-elixir-fusion', 100, null, 2, null),
  ('sapil-ombre-smoky-quartz', 100, null, 2, null),
  ('shaghaf-oud-ahmar', 75, null, 1, null),
  ('shaghaf-oud-tonka', 75, null, 1, null),
  ('swiss-arabian-walaa', 50, null, 1, null),
  ('shaghaf-oud-azraq', 75, null, 1, null),
  ('swiss-arabian-hawa', 50, null, 1, null),
  ('shumoukh-al-ghutra', 100, null, 1, null),
  ('intense-pride', 100, null, 1, null),
  ('arabiyat-prestige-uhud', 100, null, 2, null),
  ('arabiyat-prestige-swar-seduire', 100, null, 2, null),
  ('arabiyat-prestige-fahad-regal', 100, null, 2, null),
  ('arabiyat-prestige-asha-a-mauve', 110, null, 2, null),
  ('afnan-kiaana-angel', 100, null, 2, null),
  ('kayaan-intense', 100, null, 2, null),
  ('ministry-of-gourmand-creamy-biscuit', 100, null, 2, null),
  ('ophidian-sweet-surrender', 100, null, 2, null),
  ('shaghaf-oud', 75, null, 1, null),
  ('oud-07', 50, null, 1, null),
  ('pure-instinct', 100, null, 1, null),
  ('vanilla-01', 50, null, 1, null),
  ('primal-code', 100, null, 1, null),
  ('liquid-brun', 100, null, 1, null),
  ('attacks', 150, null, 1, null),
  ('musk-garden', null, 'Formato por confirmar', 1, null),
  ('shaghaf-vanilla-toffee', 75, null, 2, null),
  ('arabiyat-prestige-ramad-earthy-extrait', 100, null, 2, null),
  ('arabiyat-prestige-mouda-high-end', 100, null, 2, null),
  ('arabiyat-prestige-swar-serpentine', 100, null, 2, null),
  ('kayaan-brun', 100, null, 2, null),
  ('voux-elegante', 100, null, 2, null),
  ('al-absar-oud-al-samaawat', 100, null, 2, null),
  ('mehwish', 100, null, 2, null),
  ('gulf-orchid-baklava-bite', 100, null, 1, null),
  ('creme-of-clouds', null, 'Formato por confirmar', 1, null),
  ('december-rose', 85, null, 1, null),
  ('gulf-orchid-vanilla-latte', 100, null, 1, null),
  ('shaghaf-nectar-blush', 75, null, 1, null),
  ('arabiyat-prestige-forbidden', 100, null, 1, null),
  ('secret-garden', 100, null, 1, null),
  ('white-garden', 100, null, 1, null),
  ('arabiyat-prestige-gelato-black-current-lolly', 100, null, 2, null),
  ('arabiyat-prestige-swar-d-amour', 100, null, 2, null),
  ('al-haramain-loulou-love', 100, null, 2, null),
  ('al-haramain-loulou-rose', 100, null, 2, null),
  ('tubbees-dream-treats', 50, null, 2, null),
  ('tubbees-pink-sugar', 50, null, 2, null),
  ('tubbees-cotton-candy', 50, null, 2, null),
  ('tubbees-candy-pop', 50, null, 2, null),
  ('espray-iris', null, 'Formato por confirmar', 20, null),
  ('flint', null, 'Formato por confirmar', 1, null),
  ('zodiac', null, 'Formato por confirmar', 1, null),
  ('noa-arabic-desires', null, 'Formato por confirmar', 2, null),
  ('musk-tahara', null, 'Formato por confirmar', 6, null),
  ('pack-pride', null, 'Pack 5 × 20 ml (composición por confirmar)', 4, null),
  ('vulcan-feu', null, 'Formato por confirmar', 4, null),
  ('royal-blend-nero', null, 'Formato por confirmar', 4, null),
  ('pack-amethyst-collection', null, 'Formato por confirmar', 1, null),
  ('pack-bint-houran', null, 'Formato por confirmar', 2, null),
  ('gift-king-of-arabia', null, 'Formato por confirmar', 2, null),
  ('gift-art-of-nature-ii', null, 'Formato por confirmar', 2, null),
  ('noor-riiffs', null, 'Formato por confirmar', 3, null),
  ('pack-roll-yara', null, 'Formato por confirmar', 2, null),
  ('bint-horan-mini', null, 'Formato por confirmar', 2, null),
  ('gift-set-vintage-radio', null, 'Formato por confirmar', 1, null),
  ('brioche-vanille', null, 'Formato por confirmar', 1, null),
  ('her-confession-blanc', null, 'Formato por confirmar', 3, null),
  ('noa-hecho-a-mano', null, 'Formato por confirmar', 3, null),
  ('qaed-al-fursan-unlimited', null, 'Formato por confirmar', 6, null),
  ('qimmah-for-women', null, 'Formato por confirmar', 3, null),
  ('art-of-nature-i', null, 'Formato por confirmar', 3, null),
  ('art-of-universe', null, 'Formato por confirmar', 4, null),
  ('pure-crystal', null, 'Formato por confirmar', 3, null),
  ('musamam-white-intense', null, 'Formato por confirmar', 6, null),
  ('atheeri', null, 'Formato por confirmar', 3, null),
  ('al-haramain-amber-oud', 100, null, 3, null),
  ('al-haramain-gold-999-9', null, 'Formato por confirmar', 3, null),
  ('club-de-nuit-travel-noir', null, 'Formato por confirmar', 2, null),
  ('pack-club-de-nuit-travel-blanco', null, 'Formato por confirmar', 2, null),
  ('khamrah-qahwa', null, 'Formato por confirmar', 2, '6290360593661'),
  ('khamrah', 100, null, 4, null),
  ('momento-gold', null, 'Formato por confirmar', 3, '6295151507827'),
  ('khamrah-dukhan', null, 'Formato por confirmar', 2, '6290362342373'),
  ('liquid-brun', null, 'Formato por confirmar', 2, '6290360375694'),
  ('liquid-brun', 150, null, 6, '6298042001831'),
  ('ambientador', null, 'Formato por confirmar', 12, '6291108735145'),
  ('imany-ambientador', null, 'Formato por confirmar', 72, '3770034844099');

do $$
begin
  if exists (select 1 from _stock s left join public.products p on p.slug = s.slug where p.id is null) then
    raise exception 'hay perfumes de los documentos que no están en el catálogo';
  end if;
end $$;

-- Formato que falta: se crea (en borrador, sin PVP).
insert into public.product_variants (id, product_id, size_ml, label, position)
select extensions.uuid_generate_v5('6ba7b811-9dad-11d1-80b4-00c04fd430c8'::uuid,
         'atelier:variant:' || s.slug || ':' || coalesce(s.ml::text, 'None') || ':' || coalesce(s.label, 'None')),
       p.id, s.ml, s.label,
       (select count(*) from public.product_variants v where v.product_id = p.id)
from _stock s join public.products p on p.slug = s.slug
where not exists (
  select 1 from public.product_variants v
  where v.product_id = p.id and v.size_ml is not distinct from s.ml and v.label is not distinct from s.label)
on conflict (id) do nothing;

update _stock s set variant_id = v.id
from public.products p join public.product_variants v on v.product_id = p.id
where p.slug = s.slug and v.size_ml is not distinct from s.ml and v.label is not distinct from s.label;

update public.product_variants v set ean = s.ean
from _stock s
where v.id = s.variant_id and s.ean is not null and v.ean is null
  and not exists (select 1 from public.product_variants o where o.ean = s.ean);

do $$
declare
  v_location uuid := (select id from public.stock_locations where code = 'castelldefels');
  r record;
begin
  if (select count(*) from _stock where variant_id is not null) <> 167
     or (select sum(units) from _stock) <> 501 then
    raise exception 'hay formatos de los documentos que no existen';
  end if;
  for r in
    select pv.id as variant_id, coalesce(s.units, 0) as target,
           coalesce(l.on_hand, 0) as on_hand, coalesce(l.reserved, 0) as reserved
    from public.product_variants pv
    left join _stock s on s.variant_id = pv.id
    left join public.inventory_levels l on l.variant_id = pv.id and l.location_id = v_location
    where coalesce(s.units, 0) <> coalesce(l.on_hand, 0)
    order by pv.id
  loop
    if r.reserved > r.target then
      raise exception 'reserva viva en %: no se ajusta', r.variant_id;
    end if;
    insert into public.inventory_levels (variant_id, location_id)
    values (r.variant_id, v_location)
    on conflict do nothing;
    update public.inventory_levels set on_hand = r.target, updated_at = now()
    where variant_id = r.variant_id and location_id = v_location;
    insert into public.inventory_movements (
      variant_id, location_id, type, quantity, delta_on_hand, delta_reserved,
      on_hand_after, reserved_after, reason, reference, actor_id
    ) values (
      r.variant_id, v_location, 'STOCKTAKE_ADJUSTMENT', r.target - r.on_hand,
      r.target - r.on_hand, 0, r.target, r.reserved,
      'Existencias de apertura del 07/12/2026 (albaranes y presupuestos de compra)',
      'albaranes-2026-12-07', null
    );
  end loop;
  if (select sum(on_hand) from public.inventory_levels) <> 501 then
    raise exception 'la suma final no cuadra';
  end if;
end $$;

-- La tabla de trabajo del 13/11 ya no sirve: sus existencias quedan sustituidas.
drop table if exists internal._inv_20261113;

commit;
