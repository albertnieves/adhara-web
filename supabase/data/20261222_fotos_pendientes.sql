-- Carga de datos (no migración): fotos de 21 perfumes y publicación de los 15
-- que seguían en borrador solo por no tener foto. A petición del titular
-- (22/12/2026): «quiero dejar todo listo para poder vender» y «publicar fotos a
-- todos los perfumes que falten». Decisión §205.
--
-- - 34 WebP en public/media/brand-official/2026-12-22/, comprobados a ojo uno a
--   uno; origen brand_official, provisionales, con la página de cada foto.
-- - Seis publicados enseñaban una recreación hecha con IA, que se retira del
--   código en la misma entrega: aplicar justo después de desplegar.
-- - Fuera: pack-club-de-nuit-travel-blanco. Las únicas fotos localizadas llevan
--   la marca de agua de otra tienda. Sigue en borrador.
-- - Todo o nada e idempotente.
begin;

create temp table _fotos (slug text, n int, source text) on commit drop;
insert into _fotos values
  ('al-haramain-gold-999-9', 1, 'https://arabicparfums.com/products/amber-oud-gold-999-9-dubai-edition-al-haramain'),
  ('al-haramain-gold-999-9', 2, 'https://arabicparfums.com/products/amber-oud-gold-999-9-dubai-edition-al-haramain'),
  ('creme-of-clouds', 1, 'https://www.orientfragance.com/products/fragance-world-creme-of-clouds-100ml-eau-de-parfum-perfume-unisex'),
  ('creme-of-clouds', 2, 'https://www.orientfragance.com/products/fragance-world-creme-of-clouds-100ml-eau-de-parfum-perfume-unisex'),
  ('blue-laverne-7am-pack', 1, 'https://www.orientfragance.com/products/laverne-gift-set-blue-laverne-7am-200ml-eau-de-parfum-perfume-masculino'),
  ('musk-garden', 1, 'https://www.orientfragance.com/products/laverne-musk-garden-100ml-eau-de-parfum-perfume-femenino'),
  ('pack-sense-bolso-georgina', 1, 'https://arabicparfums.com/products/set-sense-georgina-laverne'),
  ('art-of-nature-i', 1, 'https://arabicparfums.com/products/art-of-nature-1-lattafa-pride-100ml'),
  ('art-of-universe', 1, 'https://www.lattafa-usa.com/products/art-of-universe'),
  ('art-of-universe', 2, 'https://www.lattafa-usa.com/products/art-of-universe'),
  ('atheeri', 1, 'https://www.lattafa-usa.com/products/atheeri'),
  ('atheeri', 2, 'https://www.lattafa-usa.com/products/atheeri'),
  ('her-confession-blanc', 1, 'https://www.lattafa-usa.com/products/her-confession'),
  ('her-confession-blanc', 2, 'https://www.lattafa-usa.com/products/her-confession'),
  ('freeze-in-flames', 1, 'https://www.orientfragance.com/products/riiffs-freeze-in-flames-100ml-extrait-de-parfum-perfume-unisex'),
  ('freeze-in-flames', 2, 'https://www.orientfragance.com/products/riiffs-freeze-in-flames-100ml-extrait-de-parfum-perfume-unisex'),
  ('momento-gold', 1, 'https://www.orientfragance.com/products/riiffs-momento-liquid-gold-extrait-de-parfum-perfume-unisex'),
  ('momento-gold', 2, 'https://www.orientfragance.com/products/riiffs-momento-liquid-gold-extrait-de-parfum-perfume-unisex'),
  ('noor-riiffs', 1, 'https://www.orientfragance.com/products/riifs-noor-100ml-eau-de-parfum-perfume-unisex'),
  ('noor-riiffs', 2, 'https://www.orientfragance.com/products/riifs-noor-100ml-eau-de-parfum-perfume-unisex'),
  ('zodiac', 1, 'https://www.orientfragance.com/products/paris-corner-zodiac-100ml-eau-de-parfum-perfume-unisex'),
  ('gift-set-vintage-radio', 1, 'https://arabicparfums.com/products/set-regalo-vintage-radio-lattafa-pride'),
  ('gift-set-vintage-radio', 2, 'https://arabicparfums.com/products/set-regalo-vintage-radio-lattafa-pride'),
  ('pack-pride', 1, 'https://www.lattafa-usa.com/products/lattafa-pride-5x20ml-giftset'),
  ('miss-sakura', 1, 'https://www.orientfragance.com/products/assaf-miss-sakura-200ml-eau-de-parfum-perfume-femenino'),
  ('miss-sakura', 2, 'https://arabicparfums.com/products/miss-sakura-assaf'),
  ('game-of-spades-queen', 1, 'https://www.orientfragance.com/products/jo-milano-game-of-spades-queen-women-100ml-eau-de-parfum-bharara'),
  ('reef-33-white', 1, 'https://www.orientfragance.com/products/reef-33-white-100ml-eau-de-parfum-reef'),
  ('yara-moi-aceite-concentrado', 1, 'https://www.orientfragance.com/products/lattafa-yara-moi-20ml-aceite-concentrado-perfume-femenino'),
  ('yara-moi-aceite-concentrado', 2, 'https://arabicparfums.com/products/yara-moi-concentrated-perfume-oil-20-ml-lattafa'),
  ('yara-tous-aceite-concentrado', 1, 'https://arabicparfums.com/products/yara-tous-concentrated-perfume-oil-20ml-lattafa'),
  ('yara-tous-aceite-concentrado', 2, 'https://arabicparfums.com/products/yara-tous-concentrated-perfume-oil-20ml-lattafa'),
  ('voux-turquoise', 1, 'https://www.orientfragance.com/products/voux-turquoise-emir-100ml-eau-de-parfum-paris-corner'),
  ('voux-turquoise', 2, 'https://arabicparfums.com/products/voux-turquoise-emir');

-- 1. Fotos: <slug>-1.webp (principal) y <slug>-2.webp (galería)
insert into public.product_media (product_id, url, alt, role, origin, source, provisional, position)
select p.id,
  format('/media/brand-official/2026-12-22/%s-%s.webp', f.slug, f.n),
  b.name || ' ' || p.name || ', ' || case
    when f.source like '%orientfragance.com%' then 'foto del distribuidor oficial en España'
    when f.source like '%arabicparfums.com%' then 'foto del fabricante publicada por Arabic Parfums'
    else 'foto oficial de la marca' end,
  case f.n when 1 then 'hero' else 'gallery' end, 'brand_official', f.source, true, f.n - 1
from _fotos f
join public.products p on p.slug = f.slug
join public.brands b on b.id = p.brand_id
where not exists (
  select 1 from public.product_media x
  where x.product_id = p.id and (x.url = format('/media/brand-official/2026-12-22/%s-%s.webp', f.slug, f.n)
    or (f.n = 1 and x.role = 'hero'))
);

-- 2. Publicación: solo con foto principal, PVP y peso
update public.products p set status = 'published'
where p.status = 'draft' and p.slug in (
  'al-haramain-gold-999-9',
  'creme-of-clouds',
  'blue-laverne-7am-pack',
  'musk-garden',
  'pack-sense-bolso-georgina',
  'art-of-nature-i',
  'art-of-universe',
  'atheeri',
  'her-confession-blanc',
  'freeze-in-flames',
  'momento-gold',
  'noor-riiffs',
  'zodiac',
  'gift-set-vintage-radio',
  'pack-pride'
)
and exists (select 1 from public.product_media m where m.product_id = p.id and m.role = 'hero')
and exists (select 1 from public.product_variants v where v.product_id = p.id and v.active
  and v.retail_price_cents is not null and v.shipping_weight_g is not null);

-- 3. Control: los 21 publicados y con foto principal, o no se confirma nada
do $$
begin
  if (select count(*) from _fotos f join public.products p on p.slug = f.slug and p.status = 'published'
      join public.product_media m on m.product_id = p.id and m.role = 'hero' where f.n = 1) <> 21 then
    raise exception 'No cuadran los 21 perfumes publicados con foto';
  end if;
end $$;

commit;
