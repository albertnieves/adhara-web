import type { Metadata } from 'next';
import type { CommandKind } from '@/modules/assistant';
import {
  addDays,
  dayRange,
  integer,
  madridToday,
  shortDayLabel,
} from '@/modules/control';
import type { AssistantUsageRow } from '@/modules/control/server';
import {
  listAssistantCommands,
  listAssistantUsage,
  requireControl,
} from '@/modules/control/server';
import {
  ConsoleHeader,
  ConsoleNotice,
  ConsoleSection,
  FilterLinks,
  KeyFigure,
  SeriesBars,
} from '@/modules/control/ui';
import { madridMidnight } from '@/modules/inventory';
import { madridDay } from '@/modules/reports';
import { Table } from '@/components/ui';

export const metadata: Metadata = { title: 'Ayudante' };

const PERIODS = { '7': 7, '30': 30, '90': 90 } as const;
type PeriodKey = keyof typeof PERIODS;

const INTENTS: Record<CommandKind, string> = {
  stock_query: 'Stock',
  movements_query: 'Movimientos',
  sales_query: 'Ventas',
  reorder_query: 'Reposición',
  daily_report: 'Informe del día',
  order_query: 'Pedido',
  orders_pending: 'Pedidos pendientes',
  catalog_pending: 'Pendientes del catálogo',
  help: 'Ayuda del panel',
  product_query: 'Ficha de un perfume',
  receive: 'Entrada',
  remove: 'Retirada',
  stocktake: 'Recuento',
  reorder_point: 'Aviso de reposición',
  sale: 'Rebaja',
  end_sale: 'Quitar rebaja',
  undo: 'Deshacer',
  invalid: 'Orden incompleta',
  unknown: 'No entendida',
};

function intentLabel(intent: string): string {
  if (intent.startsWith('confirm_')) return 'Confirmación';
  return intent in INTENTS ? INTENTS[intent as CommandKind] : intent;
}

const TIME = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});

function tokens(n: number) {
  if (n >= 1_000_000)
    return `${(n / 1_000_000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} M`;
  if (n >= 10_000)
    return `${(n / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })} k`;
  return integer(n);
}

function usageTotals(rows: readonly AssistantUsageRow[]) {
  const byKind = new Map<
    string,
    { calls: number; input: number; output: number }
  >();
  for (const r of rows) {
    const t = byKind.get(r.kind) ?? { calls: 0, input: 0, output: 0 };
    t.calls += r.calls;
    t.input += r.inputTokens;
    t.output += r.outputTokens;
    byKind.set(r.kind, t);
  }
  return [...byKind.entries()];
}

const USAGE_KINDS: Record<string, string> = {
  chat: 'Consultas del chat',
  daily_summary: 'Resumen del informe diario',
};

export default async function AssistantActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const { supabase } = await requireControl();
  const { periodo } = await searchParams;
  const period: PeriodKey =
    periodo && periodo in PERIODS ? (periodo as PeriodKey) : '30';
  const days = PERIODS[period];
  const today = madridToday();
  const from = addDays(today, -(days - 1));
  const to = addDays(today, 1);
  const [commands, usage] = await Promise.all([
    listAssistantCommands(supabase, madridMidnight(from)),
    listAssistantUsage(supabase, from, to),
  ]);
  const rows = commands ?? [];

  const executed = rows.filter((r) => r.status === 'executed');
  const undone = executed.filter((r) => r.undoesId !== null).length;
  const notUnderstood = rows.filter((r) => r.status === 'not_understood');
  // Los mensajes; las confirmaciones cuentan aparte como acciones.
  const messages = rows.filter((r) => !r.intent.startsWith('confirm_'));

  const byDay = new Map<string, number>();
  for (const r of messages) {
    const day = madridDay(new Date(r.createdAt));
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  }
  const series = dayRange(from, to).map((day) => ({
    key: day,
    label: shortDayLabel(day),
    short: days <= 30 ? shortDayLabel(day).split(' ')[0]! : '',
    value: byDay.get(day) ?? 0,
  }));

  const byIntent = new Map<string, { total: number; executed: number }>();
  for (const r of rows) {
    const label = intentLabel(r.intent);
    const t = byIntent.get(label) ?? { total: 0, executed: 0 };
    t.total += 1;
    if (r.status === 'executed') t.executed += 1;
    byIntent.set(label, t);
  }
  const intents = [...byIntent.entries()].sort(
    (a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0], 'es'),
  );
  const claude = usageTotals(usage);

  return (
    <main>
      <ConsoleHeader
        section="Sistema"
        title="Actividad del ayudante"
        description="Órdenes al ayudante del panel: qué se pregunta, qué se ejecuta y qué frases no entiende. Funciona con reglas y plantillas, sin llamadas de pago."
      >
        <FilterLinks
          label="Periodo"
          options={(Object.keys(PERIODS) as PeriodKey[]).map((p) => ({
            href: `/admin/control/asistente?periodo=${p}`,
            label: `${p} días`,
            active: p === period,
          }))}
        />
      </ConsoleHeader>

      {commands === null && (
        <div className="mb-6">
          <ConsoleNotice
            tone="warning"
            title="El historial del ayudante no está activado en esta base"
          >
            <p>
              Falta aplicar la migración 20261205120000 (assistant_commands). El
              ayudante responde igual, pero sin historial ni deshacer.
            </p>
          </ConsoleNotice>
        </div>
      )}

      <div className="grid grid-cols-4 gap-3">
        <KeyFigure label="Mensajes" value={integer(messages.length)} />
        <KeyFigure
          label="Acciones ejecutadas"
          value={integer(executed.length - undone)}
        />
        <KeyFigure label="Deshechas" value={integer(undone)} />
        <KeyFigure
          label="No entendidas"
          value={integer(notUnderstood.length)}
          tone={notUnderstood.length > 0 ? 'alert' : 'default'}
          note="Frases que conviene enseñarle"
        />
      </div>

      <div className="mt-8">
        <SeriesBars
          title="Mensajes por día"
          data={series}
          format={(v) => `${integer(v)} mensajes`}
        />
      </div>

      {rows.length === 0 ? (
        <p className="text-fg-muted border-border mt-10 border-y py-8 text-center text-sm">
          Sin actividad del ayudante en este periodo.
        </p>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-8">
          <ConsoleSection id="tipos" title="Por tipo de orden" className="">
            <Table caption="Órdenes por tipo" stacked={false} density="compact">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th className="text-right">Órdenes</th>
                  <th className="text-right">Ejecutadas</th>
                </tr>
              </thead>
              <tbody>
                {intents.map(([label, t]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td className="text-right font-mono tabular-nums">
                      {integer(t.total)}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {integer(t.executed)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </ConsoleSection>
          <ConsoleSection
            id="no-entendidas"
            title="Frases no entendidas"
            className=""
          >
            {notUnderstood.length === 0 ? (
              <p className="text-fg-muted text-sm">Ninguna en este periodo.</p>
            ) : (
              <Table
                caption="Las 20 frases no entendidas más recientes"
                stacked={false}
                density="compact"
              >
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Frase</th>
                  </tr>
                </thead>
                <tbody>
                  {notUnderstood.slice(0, 20).map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap">
                        {TIME.format(new Date(r.createdAt))}
                      </td>
                      <td>{r.text}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </ConsoleSection>
        </div>
      )}

      {claude.length > 0 && (
        <ConsoleSection
          id="claude"
          title="Uso de Claude (histórico)"
          className="mt-10"
        >
          <Table
            caption="Llamadas a Claude del asistente anterior en este periodo"
            stacked={false}
            density="compact"
          >
            <thead>
              <tr>
                <th>Uso</th>
                <th className="text-right">Llamadas</th>
                <th className="text-right">Entrada</th>
                <th className="text-right">Salida</th>
              </tr>
            </thead>
            <tbody>
              {claude.map(([kind, t]) => (
                <tr key={kind}>
                  <td>{USAGE_KINDS[kind] ?? kind}</td>
                  <td className="text-right font-mono tabular-nums">
                    {integer(t.calls)}
                  </td>
                  <td className="text-right font-mono tabular-nums">
                    {tokens(t.input)}
                  </td>
                  <td className="text-right font-mono tabular-nums">
                    {tokens(t.output)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <p className="text-fg-muted mt-2 text-xs">
            Registro anterior a la retirada de Claude (DECISIONS §201); ya no se
            generan llamadas nuevas.
          </p>
        </ConsoleSection>
      )}
    </main>
  );
}
