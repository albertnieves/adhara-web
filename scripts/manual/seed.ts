/*
 * Datos de demostración del manual del panel: solo contra Supabase local
 * (tests/integration/support.ts lo comprueba). Los nombres y las fotos son de
 * perfumes del catálogo; precios, costes, existencias, clientes, pedidos y
 * mensajes son inventados y el manual lo dice.
 */
import { randomUUID } from 'node:crypto';
import { admin, psql, user } from '../../tests/integration/support';

const PHOTOS = '/media/brand-official/2026-12-09';

/** slug · marca · nombre · concentración · ml · PVP · unidades · aviso */
const PRODUCTS: [
  string,
  string,
  string,
  string | null,
  number,
  number | null,
  number,
  number | null,
][] = [
  ['afnan-9am', 'Afnan', '9AM', null, 100, 3500, 6, 2],
  ['afnan-9pm', 'Afnan', '9PM', null, 100, 3500, 2, 3],
  ['afnan-9pm-elixir', 'Afnan', '9PM Elixir', null, 100, 4500, 4, 2],
  ['afnan-kiaana-angel', 'Afnan', 'Kiaana Angel', null, 100, 3000, 3, null],
  [
    'al-haramain-loulou-love',
    'Al Haramain',
    'Loulou Love',
    null,
    100,
    4000,
    0,
    2,
  ],
  [
    'al-haramain-loulou-rose',
    'Al Haramain',
    'Loulou Rose',
    null,
    100,
    4000,
    5,
    2,
  ],
  [
    'arabiyat-prestige-forbidden',
    'Arabiyat Prestige',
    'Forbidden',
    'EDP',
    100,
    3500,
    3,
    null,
  ],
  [
    'arabiyat-prestige-uhud',
    'Arabiyat Prestige',
    'Uhud',
    null,
    100,
    3500,
    7,
    null,
  ],
  [
    'gulf-orchid-vanilla-latte',
    'Gulf Orchid',
    'Vanilla Latte',
    null,
    100,
    2900,
    4,
    2,
  ],
  ['rayhaan-aloha', 'Rayhaan', 'Aloha', null, 100, 3200, 5, null],
  ['rayhaan-pharaoh', 'Rayhaan', 'Pharaoh', null, 100, 3200, 1, 2],
  [
    'jasmine-and-honey',
    'Swiss Arabian',
    'Jasmine and Honey',
    'EDP',
    100,
    5500,
    2,
    null,
  ],
  ['primal-code', 'Swiss Arabian', 'Primal Code', 'EDP', 100, 5500, 3, null],
  ['vanilla-01', 'Swiss Arabian', 'Vanilla 01', 'EDP', 50, 4500, 4, null],
];

export type Demo = {
  productId: string;
  draftId: string;
  orderId: string;
  shippingOrderId: string;
  conversationId: string;
};

const quote = (value: string | number | null) =>
  value === null
    ? 'null'
    : typeof value === 'number'
      ? String(value)
      : `'${value.replaceAll("'", "''")}'`;

async function productId(slug: string): Promise<string> {
  const { data, error } = await admin
    .from('products')
    .select('id')
    .eq('slug', slug)
    .single();
  if (error) throw error;
  return String(data.id);
}

async function variantOf(slug: string): Promise<string> {
  const { data, error } = await admin
    .from('product_variants')
    .select('id, products!inner(slug)')
    .eq('products.slug', slug)
    .limit(1)
    .single();
  if (error) throw error;
  return String(data.id);
}

async function order(
  slug: string,
  contact: Record<string, string>,
  units: number,
  shipping: boolean,
): Promise<string> {
  const { data: location } = await admin
    .from('stock_locations')
    .select('id')
    .eq('code', 'castelldefels')
    .single();
  const { data: service } = await admin
    .from('shipping_services')
    .select('id')
    .eq('active', true)
    .limit(1)
    .maybeSingle();
  const created = await admin.rpc('web_order_create', {
    p_request_id: randomUUID(),
    p_locale: 'es',
    p_fulfillment: shipping ? 'shipping' : 'click_collect',
    p_location_id: location!.id,
    p_items: [{ variant_id: await variantOf(slug), quantity: units }],
    p_contact: contact,
    p_provider: 'redsys',
    ...(shipping ? { p_shipping_service_id: service!.id } : {}),
  });
  if (created.error) throw created.error;
  const made = created.data as { order_id: string; payment_reference: string };
  const { data: row, error } = await admin
    .from('orders')
    .select('total_cents')
    .eq('id', made.order_id)
    .single();
  if (error) throw error;
  const paid = await admin.rpc('web_order_record_payment', {
    p_provider: 'redsys',
    p_reference: made.payment_reference,
    p_transaction_id: `demo-${randomUUID()}`,
    p_outcome: 'succeeded',
    p_amount_cents: row.total_cents,
    p_currency: 'EUR',
  });
  if (paid.error) throw paid.error;
  return made.order_id;
}

export async function seed(): Promise<Demo> {
  const { count } = await admin
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('slug', 'afnan-9am');
  if (count)
    throw new Error(
      'La base local ya tiene los datos del manual: pnpm exec supabase db reset --local y vuelve a empezar.',
    );
  const email = await user('system_admin');
  const values = PRODUCTS.map(
    (p, i) => `(${p.map(quote).join(', ')}, ${i * 10 + 100})`,
  ).join(',\n');
  psql(
    `begin;
    create temp table demo (slug text, brand text, name text, conc text, ml int,
      cents int, units int, notice int, pos int) on commit drop;
    insert into demo values ${values};
    insert into public.brands (slug, name)
      select distinct replace(lower(brand), ' ', '-'), brand from demo
      union values ('lattafa', 'Lattafa')
      on conflict (slug) do nothing;
    insert into public.products (brand_id, slug, name, concentration, position)
      select b.id, d.slug, d.name, d.conc, d.pos from demo d
      join public.brands b on b.name = d.brand;
    insert into public.product_variants (product_id, size_ml, retail_price_cents, sku)
      select p.id, d.ml, d.cents, 'EJ-' || d.pos from demo d
      join public.products p on p.slug = d.slug;
    insert into public.product_media (product_id, url, alt, role, origin, source)
      select p.id, '${PHOTOS}/' || d.slug || '-1.webp', d.brand || ' ' || d.name,
        'hero', 'brand_official', 'Web oficial de la marca'
      from demo d join public.products p on p.slug = d.slug;
    insert into public.product_media (product_id, url, alt, role, origin, source, position)
      select p.id, '${PHOTOS}/afnan-9am-2.webp', 'Afnan 9AM, caja', 'gallery',
        'brand_official', 'Web oficial de la marca', 1
      from public.products p where p.slug = 'afnan-9am';
    insert into public.product_translations (product_id, locale, tagline, description)
      select p.id, l, 'Frase corta de ejemplo', 'Descripción de ejemplo para el manual.'
      from public.products p join demo d on d.slug = p.slug
      cross join unnest(array['es', 'ca', 'en']) as l
      where d.pos > 120;
    update public.products set status = 'published'
      where slug in (select slug from demo);

    -- Borrador sin foto ni PVP: el que se completa en el manual.
    insert into public.products (brand_id, slug, name, position)
      select id, 'secret-garden', 'Secret Garden', 90
      from public.brands where name = 'Swiss Arabian';

    select set_config('request.jwt.claims', json_build_object(
      'sub', (select id from auth.users where email = :'email'),
      'aal', 'aal2', 'role', 'authenticated')::text, true);
    select public.admin_record_inventory_movement(v.id, l.id,
        'PURCHASE_RECEIPT', d.units, null, 'Albarán de ejemplo 001')
      from demo d join public.products p on p.slug = d.slug
      join public.product_variants v on v.product_id = p.id
      cross join public.stock_locations l
      where l.code = 'castelldefels' and d.units > 0;
    update public.inventory_levels il set reorder_point = d.notice
      from demo d join public.products p on p.slug = d.slug
      join public.product_variants v on v.product_id = p.id
      where il.variant_id = v.id and d.notice is not null;
    insert into internal.variant_cost_records (variant_id, cost_net_cents, note)
      select v.id, round(d.cents / 2.6), 'Coste de ejemplo' from demo d
      join public.products p on p.slug = d.slug
      join public.product_variants v on v.product_id = p.id;
    insert into internal.suppliers (name, contact_name, email, lead_time_days)
      values ('Proveedor de ejemplo', 'Persona de contacto', 'pedidos@example.com', 5);
    insert into internal.supplier_variants (supplier_id, variant_id, preferred)
      select s.id, v.id, true from internal.suppliers s
      cross join demo d join public.products p on p.slug = d.slug
      join public.product_variants v on v.product_id = p.id;

    update public.product_variants set shipping_weight_g = 420;
    insert into public.shipping_settings (sender_name, address_line1, postal_code,
      city, phone, email, packaging_weight_g, shipping_vat_bps)
      values ('L''Atelier du Désert', 'Carrer de Pompeu Fabra 1', '08860',
        'Castelldefels', '600000000', 'tienda@example.com', 100, 2100)
      on conflict (id) do nothing;
    insert into public.shipping_rates (zone, price_cents, free_from_cents, active)
      values ('peninsula', null, 6000, true), ('baleares', null, null, true)
      on conflict (zone) do update set active = true;

    with s as (
      insert into public.shipping_services (provider, code, carrier_code,
        carrier_name, name, zones, transit_days, active)
        values ('manual', 'ejemplo-24', 'ejemplo', 'Transportista de ejemplo',
          'Entrega en 24-48 h', '{peninsula}', 2, true) returning id
    ) insert into internal.shipping_service_rates
        (service_id, zone, min_weight_g, max_weight_g, cost_cents)
        select id, 'peninsula', 1, 5000, 480 from s;

    select public.admin_create_purchase_order(
      (select id from internal.suppliers limit 1),
      (select id from public.stock_locations where code = 'castelldefels'),
      (select jsonb_agg(jsonb_build_object('variant_id', v.id, 'quantity', 6,
          'unit_cost_net_cents', 1500))
        from public.product_variants v join public.products p on p.id = v.product_id
        where p.slug in ('al-haramain-loulou-love', 'afnan-9pm')),
      current_date + 5, 'Pedido de ejemplo');
    select public.admin_transition_purchase_order(id, revision, 'order')
      from internal.purchase_orders;

    insert into public.discount_codes (code, description, kind, percent_bp, min_items_cents)
      values ('CLUB-7K3Q9M', 'Boletín de enero (ejemplo)', 'percent', 1000, 4000);
    insert into public.promotions (name, kind, percent_bp, min_items_cents)
      values ('Rebajas de enero (ejemplo)', 'percent', 1000, 10000);
    insert into public.newsletter_subscribers (email, locale, consent_version)
      values ('marta@example.com', 'es', '2026-10'), ('joan@example.com', 'ca', '2026-10');
    insert into public.message_templates (title, locale, body) values
      ('Plazo de envío', 'es', 'Los pedidos se preparan en 24 horas laborables y llegan en 1 a 3 días.');
    commit;`,
    { email },
  );
  return {
    productId: await productId('afnan-9am'),
    draftId: await productId('secret-garden'),
    ...(await sales()),
  };
}

/** Pedidos web, mensajes y un pedido a proveedor. */
async function sales() {
  const person = (full_name: string, email: string) => ({
    full_name,
    email,
    phone: '600000000',
  });
  const orderId = await order(
    'afnan-9pm-elixir',
    person('Marta Ejemplo', 'marta@example.com'),
    1,
    false,
  );
  await order(
    'rayhaan-aloha',
    person('Joan Exemple', 'joan@example.com'),
    2,
    false,
  );
  const shippingOrderId = await order(
    'jasmine-and-honey',
    {
      ...person('Núria Ejemplo', 'nuria@example.com'),
      address_line1: 'Calle de Ejemplo 1',
      postal_code: '28001',
      city: 'Madrid',
    },
    1,
    true,
  );
  const conversation = await admin.rpc('web_contact_submit', {
    p_request_id: randomUUID(),
    p_locale: 'es',
    p_topic: 'product',
    p_full_name: 'Marta Ejemplo',
    p_email: 'marta@example.com',
    p_subject: '¿Tendréis Loulou Love?',
    p_body:
      'Hola, he visto que Loulou Love está agotado. ¿Sabéis cuándo volverá a haber? Gracias.',
  });
  if (conversation.error) throw conversation.error;
  const { data: row, error } = await admin
    .from('conversations')
    .select('id')
    .limit(1)
    .single();
  if (error) throw error;
  return { orderId, shippingOrderId, conversationId: String(row.id) };
}
