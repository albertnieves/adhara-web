import { assistantNames } from '@/modules/assistant/server';
import { requirePermission } from '@/modules/auth/server';

/** Nombres de perfumes para sugerir mientras se escribe. Sin precios. */
export const dynamic = 'force-dynamic';

export async function GET() {
  const staff = await requirePermission('agent.use');
  return Response.json(
    { names: await assistantNames(staff) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
