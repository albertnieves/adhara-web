import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { requireStaff } from '@/modules/auth/server';

/** Manual del panel en PDF (`pnpm manual` lo genera). Solo para el equipo. */
export const dynamic = 'force-dynamic';

const FILE = join(process.cwd(), 'docs/manual/manual-del-panel.pdf');

export async function GET() {
  await requireStaff();
  return new Response(new Uint8Array(await readFile(FILE)), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="manual-del-panel.pdf"',
      'Cache-Control': 'private, no-store',
    },
  });
}
