import { beforeEach, describe, expect, it, vi } from 'vitest';

/*
 * Subir una foto como «Principal» cuando el perfume ya tiene una: la base solo
 * admite una (product_media_one_hero), así que la nueva entra en la galería y
 * después se cambian con admin_set_primary_media.
 */

const PRODUCT = '11111111-1111-4111-8111-111111111111';
const calls: [string, unknown][] = [];
let promotion: { error: { message: string } | null };

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/image-signature', () => ({
  isGenuineImage: () => Promise.resolve(true),
}));
vi.mock('@/modules/auth/server', () => ({
  requirePermission: () =>
    Promise.resolve({
      supabase: {
        storage: {
          from: () => ({
            upload: () => Promise.resolve({ error: null }),
            getPublicUrl: () => ({
              data: { publicUrl: 'https://example.test/foto.png' },
            }),
          }),
        },
        from: () => ({
          select: () => ({ eq: () => Promise.resolve({ count: 1 }) }),
          insert: (row: { role: string }) => {
            calls.push(['insert', row.role]);
            return {
              select: () => ({
                single: () =>
                  Promise.resolve({ data: { id: 'nueva' }, error: null }),
              }),
            };
          },
        }),
        rpc: (name: string, args: unknown) => {
          calls.push([name, args]);
          return Promise.resolve(promotion);
        },
      },
    }),
}));

async function upload(role: string) {
  const { uploadMedia } = await import('@/modules/catalog/server/actions');
  const form = new FormData();
  form.set('productId', PRODUCT);
  form.set('origin', 'own_photo');
  form.set('role', role);
  form.set('file', new File(['x'], 'foto.png', { type: 'image/png' }));
  return uploadMedia({ status: 'idle' }, form);
}

describe('uploadMedia', () => {
  beforeEach(() => {
    calls.length = 0;
    promotion = { error: null };
  });

  it('la principal entra en la galería y luego ocupa su sitio', async () => {
    const state = await upload('hero');
    expect(calls).toEqual([
      ['insert', 'gallery'],
      [
        'admin_set_primary_media',
        { p_product_id: PRODUCT, p_media_id: 'nueva' },
      ],
    ]);
    expect(state).toMatchObject({ status: 'ok' });
  });

  it('si no se puede cambiar, dice dónde ha quedado', async () => {
    promotion = { error: { message: 'x' } };
    const state = await upload('hero');
    expect(state).toMatchObject({ status: 'error' });
    expect(JSON.stringify(state)).toContain('galería');
  });

  it('las demás no tocan la principal', async () => {
    await upload('gallery');
    expect(calls).toEqual([['insert', 'gallery']]);
  });
});
