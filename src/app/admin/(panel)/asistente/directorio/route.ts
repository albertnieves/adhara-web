import { assistantCatalog } from '@/modules/assistant/server';
import { requirePermission } from '@/modules/auth/server';

/** Perfumes para sugerir mientras se escribe y para elegir uno. Sin precios. */
export const dynamic = 'force-dynamic';

export async function GET() {
  const staff = await requirePermission('agent.use');
  return Response.json(await assistantCatalog(staff), {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
