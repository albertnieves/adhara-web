import type { Permission } from '@/modules/auth';
import type { Guide, ProductTarget } from '@/modules/manual';
import { MANUAL_PAGES, guideById } from '@/modules/manual';
import type { AssistantReply, ProductCard, ReplyBlock } from './commands';
import { productHref } from './product-link';

/*
 * Respuesta de una guía del manual: el perfume en el que se hace (o un
 * buscador para elegirlo), los pasos y a dónde ir. A quien no tiene permiso
 * se le dice a quién pedirlo, sin enlaces que no podría abrir.
 */

const ACTION_LABELS: Record<string, string> = {
  formatos: 'Abrir sus precios y formatos',
  stock: 'Abrir su stock',
  datos: 'Abrir sus datos',
  imagenes: 'Abrir sus fotos',
  textos: 'Abrir sus textos',
  'perfil-olfativo': 'Abrir su perfil olfativo',
  eliminar: 'Abrir su ficha',
};

export function productAction(
  target: ProductTarget,
  product: { id: string; name: string },
): { label: string; href: string } {
  const label =
    target.page === 'inventario'
      ? 'Abrir en Inventario'
      : target.section
        ? (ACTION_LABELS[target.section] ?? 'Abrir su ficha')
        : 'Abrir su ficha';
  return { label, href: productHref(target, product) };
}

/** Todo lo que se puede hacer con un perfume, para «abre 9AM». */
export function productActions(
  product: { id: string; name: string },
  can: (permission: Permission) => boolean,
): { label: string; href: string }[] {
  const ficha = (label: string, section: string) => ({
    label,
    href: `/admin/catalogo/${product.id}${section}`,
  });
  return [
    ...(can('catalog.edit')
      ? [
          ficha('Abrir su ficha', ''),
          ficha('Precio y formatos', '#formatos'),
          ficha('Fotos', '#imagenes'),
          ficha('Textos', '#textos'),
        ]
      : []),
    ...(can('inventory.view')
      ? [
          {
            label: 'Stock',
            href: productHref({ page: 'inventario' }, product),
          },
        ]
      : []),
  ];
}

export function manualLink(guideId?: string): ReplyBlock {
  const page = guideId ? MANUAL_PAGES[guideId] : undefined;
  return {
    kind: 'link',
    label: page ? `Ver en el manual, página ${page}` : 'Abrir el manual (PDF)',
    href: page ? `/admin/manual#page=${page}` : '/admin/manual',
    newTab: true,
  };
}

/** Lo que se sabe del perfume del que habla la pregunta. */
export type GuideProduct =
  | { kind: 'none' }
  | { kind: 'cards'; cards: ProductCard[] }
  | { kind: 'brand'; brandName: string };

export function guideAnswer({
  guide,
  related,
  product,
  can,
  trouble,
}: {
  guide: Guide;
  related: readonly Guide[];
  product: GuideProduct;
  can: (permission: Permission) => boolean;
  /** La pregunta cuenta un problema: los avisos van antes que los pasos. */
  trouble: boolean;
}): AssistantReply {
  const single =
    product.kind === 'cards' && product.cards.length === 1
      ? product.cards[0]!.id
      : null;
  const buttons = (label: string, guides: readonly Guide[]): ReplyBlock[] =>
    guides.length
      ? [
          {
            kind: 'related',
            label,
            questions: guides.map((g) => g.title),
            productId: single,
          },
        ]
      : [];
  const next = (guide.next ?? []).flatMap((id) => guideById(id) ?? []);
  const others = buttons(
    'Quizá buscabas:',
    related.filter((g) => !next.includes(g)),
  );
  if (guide.permission && !can(guide.permission))
    return {
      kind: 'answer',
      title: guide.title,
      blocks: [
        { kind: 'text', text: guide.summary },
        {
          kind: 'text',
          text: 'Tu cuenta no tiene permiso para hacerlo: pídeselo a quien administra la tienda.',
        },
        ...others,
      ],
    };

  const blocks: ReplyBlock[] = [];
  if (guide.product) {
    if (product.kind === 'cards')
      blocks.push({ kind: 'products', items: product.cards });
    else
      blocks.push({
        kind: 'picker',
        question: '¿Qué perfume es? Púlsalo para ir directamente.',
        query: product.kind === 'brand' ? product.brandName : '',
        target: guide.product,
      });
  }
  const problems: ReplyBlock[] = guide.problems?.length
    ? [{ kind: 'problems', items: [...guide.problems] }]
    : [];
  if (trouble) blocks.push(...problems);
  blocks.push({ kind: 'steps', steps: [...guide.steps] });
  if (guide.tips?.length) blocks.push({ kind: 'tips', tips: [...guide.tips] });
  if (!trouble) blocks.push(...problems);
  if (guide.href && !guide.product)
    blocks.push({
      kind: 'link',
      label: `Ir a ${guide.place.split(' → ').slice(0, 2).join(' → ')}`,
      href: guide.href,
    });
  blocks.push(
    ...buttons('Después, en este orden:', next),
    manualLink(guide.id),
    ...others,
  );
  return { kind: 'answer', title: guide.title, blocks };
}
