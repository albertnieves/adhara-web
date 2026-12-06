import { confirmInput } from '@/modules/assistant';
import { handleConfirm } from '@/modules/assistant/server';
import { requirePermission } from '@/modules/auth/server';

/**
 * Confirmar un plan del ayudante. El plan vuelve del navegador: se valida
 * con zod y cada paso comprueba otra vez los permisos de quien confirma.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: Request) {
  const staff = await requirePermission('agent.use');
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== new URL(request.url).host)
    return Response.json({ error: 'Origen no permitido' }, { status: 403 });
  const parsed = confirmInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: 'Plan no válido' }, { status: 400 });
  return Response.json(await handleConfirm(staff, parsed.data), {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
