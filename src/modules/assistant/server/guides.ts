import 'server-only';
import { formatEuros } from '@/lib/money';
import type { Permission } from '@/modules/auth';
import { isAllowed } from '@/modules/auth';
import type { StaffContext } from '@/modules/auth/server';
import { getDefaultLocation, listStock } from '@/modules/inventory/server';
import type { ProductTarget } from '@/modules/manual';
import { helpAnswer } from '../domain/answers';
import type { AssistantReply, ProductCard } from '../domain/commands';
import type { Directory, DirectoryProduct } from '../domain/directory';
import { productLabel } from '../domain/directory';
import type { GuideProduct } from '../domain/guide-answer';
import {
  guideAnswer,
  manualLink,
  productAction,
  productActions,
} from '../domain/guide-answer';
import { searchGuides } from '../domain/guides';
import { searchHelp } from '../domain/help';
import type { Mention } from '../domain/mention';
import { findMention } from '../domain/mention';
import { suggest } from '../domain/phrases';
import { normalize } from '../domain/text';
import { heroImages, loadDirectory } from './directory';

/*
 * Preguntas sobre el panel: busca la guía en el manual y el perfume del que
 * se habla en el catálogo, y responde con los pasos y el botón que lleva a
 * su ficha. Solo lee, con la sesión de quien pregunta.
 */

const STATUS = {
  draft: 'Borrador: los clientes aún no lo ven',
  published: 'Publicado en la tienda',
  archived: 'Archivado',
} as const;

const TROUBLE =
  /\b(?:no|error|problema|falla|mal|equivocad[oa]|por que|imposible)\b/;

type Can = (permission: Permission) => boolean;

async function cards(
  staff: StaffContext,
  products: readonly DirectoryProduct[],
  actions: (product: { id: string; name: string }) => ProductCard['actions'],
  can: Can,
): Promise<ProductCard[]> {
  const ids = products.map((p) => p.productId);
  const stock = async () => {
    if (!can('inventory.view')) return [];
    const location = await getDefaultLocation(staff.supabase);
    return location ? listStock(staff.supabase, location.id) : [];
  };
  const [images, levels] = await Promise.all([
    heroImages(staff.supabase, ids),
    stock(),
  ]);
  const available = new Map(
    levels.map((row) => [row.variantId, row.onHand - row.reserved]),
  );
  return products.map((product) => ({
    id: product.productId,
    label: productLabel(product),
    thumb: images.get(product.productId) ?? null,
    facts: [
      STATUS[product.status],
      ...product.variants
        .filter((v) => v.active)
        .map((v) => {
          const left = available.get(v.variantId);
          return [
            v.label,
            v.retailCents === null
              ? 'sin precio'
              : formatEuros(v.retailCents, 'es'),
            ...(v.compareAtCents === null
              ? []
              : [`antes ${formatEuros(v.compareAtCents, 'es')}`]),
            ...(left === undefined
              ? []
              : [left > 0 ? `quedan ${left}` : 'agotado']),
          ].join(' · ');
        }),
    ],
    actions: actions({ id: product.productId, name: product.name }),
  }));
}

function mentioned(
  question: string,
  directory: Directory,
  openProductId: string | undefined,
): Mention {
  const mention = findMention(question, directory);
  if (mention.kind !== 'none' || !openProductId) return mention;
  // «Este perfume», desde su ficha.
  const open = directory.find((p) => p.productId === openProductId);
  return open ? { kind: 'product', product: open, rest: question } : mention;
}

function productsOf(mention: Mention): DirectoryProduct[] {
  if (mention.kind === 'product') return [mention.product];
  if (mention.kind === 'several') return mention.products;
  return [];
}

async function guideProduct(
  staff: StaffContext,
  target: ProductTarget,
  mention: Mention,
  can: Can,
): Promise<GuideProduct> {
  if (mention.kind === 'brand')
    return { kind: 'brand', brandName: mention.brandName };
  const products = productsOf(mention);
  if (!products.length) return { kind: 'none' };
  return {
    kind: 'cards',
    cards: await cards(staff, products, (p) => [productAction(target, p)], can),
  };
}

async function productAnswer(
  staff: StaffContext,
  products: readonly DirectoryProduct[],
  can: Can,
): Promise<AssistantReply> {
  const single = products.length === 1;
  return {
    kind: 'answer',
    title: single ? productLabel(products[0]!) : '¿Cuál de estos?',
    blocks: [
      {
        kind: 'products',
        items: await cards(
          staff,
          products,
          (p) =>
            single
              ? productActions(p, can)
              : productActions(p, can).slice(0, 1),
          can,
        ),
      },
    ],
  };
}

/**
 * Responde con el manual. `strict`: la frase no era una pregunta clara; si
 * el manual tampoco la reconoce, se dice que no se ha entendido.
 */
export async function answerFromManual(
  staff: StaffContext,
  question: string,
  {
    openProductId,
    preferProduct = false,
    strict = false,
  }: { openProductId?: string; preferProduct?: boolean; strict?: boolean },
): Promise<AssistantReply> {
  const can: Can = (permission) =>
    isAllowed({ role: staff.role, aal: 'aal2' }, permission);
  if (/\bmanual\b/.test(normalize(question)))
    return {
      kind: 'answer',
      title: 'El manual del panel',
      blocks: [
        {
          kind: 'text',
          text: 'Todos los procedimientos, paso a paso y con imágenes. También puedes preguntarme aquí lo que necesites.',
        },
        manualLink(),
      ],
    };

  const directory = await loadDirectory(staff.supabase);
  const mention = mentioned(question, directory, openProductId);
  const named = productsOf(mention);
  if (preferProduct && named.length) return productAnswer(staff, named, can);

  const [hit, ...others] = searchGuides(
    mention.kind === 'none' ? question : mention.rest,
  );
  if (hit)
    return guideAnswer({
      guide: hit.guide,
      related: others.map((o) => o.guide),
      product: hit.guide.product
        ? await guideProduct(staff, hit.guide.product, mention, can)
        : { kind: 'none' },
      can,
      trouble: TROUBLE.test(normalize(question)),
    });
  // Solo el nombre de un perfume: su tarjeta. El de la ficha abierta no
  // cuenta, porque nadie lo ha nombrado.
  if (findMention(question, directory).kind !== 'none' && named.length)
    return productAnswer(staff, named, can);

  const help = searchHelp(question);
  if (help.length) return helpAnswer(help);
  if (!strict) return helpAnswer([]);
  return {
    kind: 'not_understood',
    message:
      'No te he entendido. Dime qué quieres hacer con otras palabras, o el nombre del perfume.',
    suggestions: suggest(question, can, 3),
  };
}
