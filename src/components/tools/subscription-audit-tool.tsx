'use client';

import { useEffect, useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Plus, Trash2, TriangleAlert } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/lib/format';

interface ToolProps {
  initialState?: unknown;
  onStateChange?: (state: Record<string, unknown>) => void;
}

type CycleId = 'monthly' | 'quarterly' | 'semiannual' | 'yearly';

interface SubscriptionRow {
  id: string;
  name: string;
  price: string;
  cycle: CycleId;
  category: string;
}

const CYCLES: { id: CycleId; label: string; perYear: number }[] = [
  { id: 'monthly', label: 'Monthly', perYear: 12 },
  { id: 'quarterly', label: 'Quarterly', perYear: 4 },
  { id: 'semiannual', label: 'Semiannual', perYear: 2 },
  { id: 'yearly', label: 'Yearly', perYear: 1 },
];

const CATEGORY_IDS = ['Streaming', 'Software', 'Utilities', 'Health', 'News', 'Other'] as const;

const CHART_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

const EXAMPLE_ROWS: Omit<SubscriptionRow, 'id'>[] = [
  { name: 'Video streaming', price: '15.99', cycle: 'monthly', category: 'Streaming' },
  { name: 'Design suite', price: '120', cycle: 'yearly', category: 'Software' },
  { name: 'Internet', price: '45', cycle: 'monthly', category: 'Utilities' },
  { name: 'Gym membership', price: '39.99', cycle: 'monthly', category: 'Health' },
];

let rowIdCounter = 0;

function makeRow(partial?: Partial<SubscriptionRow>): SubscriptionRow {
  rowIdCounter += 1;
  return {
    id: `row-${rowIdCounter}`,
    name: partial?.name ?? '',
    price: partial?.price ?? '',
    cycle: partial?.cycle ?? 'monthly',
    category: partial?.category ?? 'Other',
  };
}

function readRecord(value: unknown): Record<string, unknown> | null {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function readCycle(value: unknown): CycleId {
  return CYCLES.some((cycle) => cycle.id === value) ? (value as CycleId) : 'monthly';
}

function readCategory(value: unknown): string {
  return typeof value === 'string' && CATEGORY_IDS.includes(value as (typeof CATEGORY_IDS)[number])
    ? value
    : 'Other';
}

function readPrice(value: unknown): string {
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function mergeRows(initialState: unknown): SubscriptionRow[] {
  const raw = readRecord(initialState);
  const rows = raw && Array.isArray(raw.rows) ? raw.rows : null;
  if (!rows) return [];
  const merged: SubscriptionRow[] = [];
  for (const item of rows) {
    const record = readRecord(item);
    if (!record) continue;
    merged.push(
      makeRow({
        name: typeof record.name === 'string' ? record.name : '',
        price: readPrice(record.price),
        cycle: readCycle(record.cycle),
        category: readCategory(record.category),
      }),
    );
  }
  return merged.slice(0, 24);
}

function cyclesPerYear(cycle: CycleId): number {
  return CYCLES.find((entry) => entry.id === cycle)?.perYear ?? 12;
}

function SubsTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ name?: string | number; value?: number | string }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  if (!entry) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-sm">
      <div className="mb-1 font-medium">{entry.name}</div>
      <div className="flex items-center justify-between gap-6">
        <span className="text-muted-foreground">Per month</span>
        <span className="font-medium tabular-nums">
          {typeof entry.value === 'number' ? formatCurrency(entry.value) : entry.value}
        </span>
      </div>
    </div>
  );
}

export default function SubscriptionAuditTool({ initialState, onStateChange }: ToolProps) {
  const [rows, setRows] = useState<SubscriptionRow[]>(() => mergeRows(initialState));

  const reportedState = useMemo<Record<string, unknown>>(
    () => ({ rows: rows.map(({ name, price, cycle, category }) => ({ name, price, cycle, category })) }),
    [rows],
  );

  useEffect(() => {
    if (!onStateChange) return;
    const id = window.setTimeout(() => onStateChange(reportedState), 400);
    return () => window.clearTimeout(id);
  }, [onStateChange, reportedState]);

  const validRows = useMemo(
    () =>
      rows
        .map((row) => {
          const price = Number(row.price);
          const perMonth = Number.isFinite(price) && price > 0 ? (price * cyclesPerYear(row.cycle)) / 12 : 0;
          return {
            ...row,
            monthly: perMonth,
            yearly: perMonth * 12,
            counted: row.name.trim() !== '' && perMonth > 0,
          };
        })
        .filter((row) => row.counted),
    [rows],
  );

  const monthlyTotal = validRows.reduce((sum, row) => sum + row.monthly, 0);
  const annualTotal = monthlyTotal * 12;

  const pieData = useMemo(() => {
    const byCategory = new Map<string, number>();
    for (const row of validRows) {
      byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + row.monthly);
    }
    return [...byCategory.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [validRows]);

  const breakdown = useMemo(() => [...validRows].sort((a, b) => b.yearly - a.yearly), [validRows]);

  const updateRow = (id: string, patch: Partial<SubscriptionRow>) => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  const addRow = () => {
    setRows((prev) => [...prev, makeRow()]);
  };

  const loadExamples = () => {
    setRows(EXAMPLE_ROWS.map((row) => makeRow(row)));
  };

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Subscriptions</CardTitle>
          <CardDescription>
            Track your recurring charges to see the true annual cost.
          </CardDescription>
          <CardAction>
            <Button variant="outline" onClick={addRow} className="min-h-11">
              <Plus />
              Add subscription
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {rows.length === 0 ? (
            <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed p-6">
              <div>
                <p className="text-sm font-medium">No subscriptions yet</p>
                <p className="text-sm text-muted-foreground">
                  Track your recurring charges to see the true annual cost.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={loadExamples}
                  className="min-h-11 border-emerald-600/40 text-emerald-700 hover:bg-emerald-600/10 hover:text-emerald-700 dark:border-emerald-500/40 dark:text-emerald-400 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-400"
                >
                  Load example data
                </Button>
                <Button variant="outline" onClick={addRow} className="min-h-11">
                  <Plus />
                  Add subscription
                </Button>
              </div>
            </div>
          ) : (
            rows.map((row) => (
              <div
                key={row.id}
                className="grid gap-3 rounded-xl border p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,110px)_minmax(0,140px)_minmax(0,140px)_auto]"
              >
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`sub-name-${row.id}`} className="text-xs text-muted-foreground">
                    Name
                  </Label>
                  <Input
                    id={`sub-name-${row.id}`}
                    type="text"
                    className="min-h-11"
                    placeholder="Subscription name"
                    value={row.name}
                    onChange={(event) => updateRow(row.id, { name: event.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`sub-price-${row.id}`} className="text-xs text-muted-foreground">
                    Price
                  </Label>
                  <Input
                    id={`sub-price-${row.id}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    className="min-h-11"
                    placeholder="0.00"
                    value={row.price}
                    onChange={(event) => updateRow(row.id, { price: event.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`sub-cycle-${row.id}`} className="text-xs text-muted-foreground">
                    Billing cycle
                  </Label>
                  <Select
                    value={row.cycle}
                    onValueChange={(value) => updateRow(row.id, { cycle: readCycle(value) })}
                  >
                    <SelectTrigger id={`sub-cycle-${row.id}`} className="min-h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CYCLES.map((cycle) => (
                        <SelectItem key={cycle.id} value={cycle.id}>
                          {cycle.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor={`sub-category-${row.id}`} className="text-xs text-muted-foreground">
                    Category
                  </Label>
                  <Select
                    value={row.category}
                    onValueChange={(value) => updateRow(row.id, { category: readCategory(value) })}
                  >
                    <SelectTrigger id={`sub-category-${row.id}`} className="min-h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_IDS.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400"
                    aria-label={`Remove ${row.name.trim() !== '' ? row.name : 'subscription'}`}
                    onClick={() => removeRow(row.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {rows.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Annual impact</CardTitle>
              <CardDescription>Monthly equivalents across all tracked subscriptions.</CardDescription>
              <CardAction>
                <Badge variant="secondary">
                  {validRows.length} {validRows.length === 1 ? 'subscription' : 'subscriptions'}
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">
                    {formatCurrency(monthlyTotal)}
                  </span>
                  <span className="text-sm text-muted-foreground">per month</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">
                    {formatCurrency(annualTotal)}
                  </span>
                  <span className="text-sm text-muted-foreground">per year</span>
                </div>
              </div>

              {monthlyTotal > 100 && (
                <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-300">
                  <TriangleAlert />
                  <AlertTitle>Subscription load is high</AlertTitle>
                  <AlertDescription>
                    That is over {formatCurrency(1200)} a year — review the biggest line items.
                  </AlertDescription>
                </Alert>
              )}

              {pieData.length > 0 ? (
                <>
                  <Separator />
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Tooltip content={<SubsTooltip />} />
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={55}
                          outerRadius={80}
                          paddingAngle={2}
                          stroke="var(--background)"
                          strokeWidth={2}
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-2">
                    {pieData.map((entry, index) => (
                      <span
                        key={entry.name}
                        className="inline-flex items-center gap-2 text-xs text-muted-foreground"
                      >
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
                        />
                        {entry.name}
                        <span className="font-medium text-foreground tabular-nums">
                          {formatCurrency(entry.value)}
                        </span>
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Add a name and a price to at least one subscription to see the summary.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Breakdown</CardTitle>
              <CardDescription>Sorted by annualized cost, largest first.</CardDescription>
            </CardHeader>
            <CardContent>
              {breakdown.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No completed rows yet. Fill in a name and a price above.
                </p>
              ) : (
                <div className="flex max-h-96 flex-col divide-y overflow-y-auto pr-1">
                  {breakdown.map((row) => (
                    <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-medium">{row.name}</span>
                        <Badge variant="outline" className="shrink-0">
                          {row.category}
                        </Badge>
                      </div>
                      <div className="flex items-baseline gap-4 text-sm">
                        <span className="text-muted-foreground tabular-nums">
                          {formatCurrency(row.monthly)}/mo
                        </span>
                        <span className="font-medium tabular-nums">{formatCurrency(row.yearly)}/yr</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
