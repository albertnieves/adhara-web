import { messageInput } from '@/modules/assistant';
import { handleMessage } from '@/modules/assistant/server';
import { requirePermission } from '@/modules/auth/server';

/** Mensajes al ayudante: reglas y plantillas, sin IA de pago (DECISIONS §201). */
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const staff = await requirePermission('agent.use');
  // Solo desde el propio panel.
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== new URL(request.url).host)
    return Response.json({ error: 'Origen no permitido' }, { status: 403 });
  const parsed = messageInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: 'Mensaje no válido' }, { status: 400 });
  return Response.json(await handleMessage(staff, parsed.data, new Date()), {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
