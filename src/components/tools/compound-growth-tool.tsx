'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { formatCurrency } from '@/lib/format';

interface ToolProps {
  initialState?: unknown;
  onStateChange?: (state: Record<string, unknown>) => void;
}

interface GrowthState {
  initial: string;
  monthly: string;
  years: number;
  annualReturn: number;
  showReal: boolean;
  inflation: string;
}

const DEFAULT_STATE: GrowthState = {
  initial: '5000',
  monthly: '300',
  years: 20,
  annualReturn: 7,
  showReal: true,
  inflation: '2.5',
};

const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 0,
});

function readRecord(value: unknown): Record<string, unknown> | null {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function readNumericString(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function readBounded(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function mergeInitialState(initialState: unknown): GrowthState {
  const raw = readRecord(initialState);
  if (!raw) return { ...DEFAULT_STATE };
  return {
    initial: readNumericString(raw.initial, DEFAULT_STATE.initial),
    monthly: readNumericString(raw.monthly, DEFAULT_STATE.monthly),
    years: Math.round(readBounded(raw.years, 1, 50, DEFAULT_STATE.years)),
    annualReturn: readBounded(raw.annualReturn, 0, 15, DEFAULT_STATE.annualReturn),
    showReal: typeof raw.showReal === 'boolean' ? raw.showReal : DEFAULT_STATE.showReal,
    inflation: readNumericString(raw.inflation, DEFAULT_STATE.inflation),
  };
}

function parseAmount(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

interface GrowthPoint {
  year: number;
  nominal: number;
  real: number;
}

function GrowthTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string | number; value?: number | string }>;
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-sm">
      <div className="mb-1 font-medium">
        {typeof label === 'number' ? `Year ${label + 1}` : `Year ${label}`}
      </div>
      {payload.map((entry, index) => (
        <div key={`${String(entry.name ?? 'series')}-${index}`} className="flex items-center justify-between gap-6">
          <span className="text-muted-foreground">{entry.name}</span>
          <span className="font-medium tabular-nums">
            {typeof entry.value === 'number' ? formatCurrency(entry.value) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function CompoundGrowthTool({ initialState, onStateChange }: ToolProps) {
  const [state, setState] = useState<GrowthState>(() => mergeInitialState(initialState));

  const reportedState = useMemo<Record<string, unknown>>(() => ({ ...state }), [state]);

  useEffect(() => {
    if (!onStateChange) return;
    const id = window.setTimeout(() => onStateChange(reportedState), 400);
    return () => window.clearTimeout(id);
  }, [onStateChange, reportedState]);

  const initial = parseAmount(state.initial);
  const monthly = parseAmount(state.monthly);
  const monthlyRate = state.annualReturn / 100 / 12;
  const inflation = parseAmount(state.inflation);

  const series = useMemo<GrowthPoint[]>(() => {
    const points: GrowthPoint[] = [{ year: 0, nominal: initial, real: initial }];
    let balance = initial;
    for (let year = 1; year <= state.years; year++) {
      for (let month = 0; month < 12; month++) {
        balance = balance * (1 + monthlyRate) + monthly;
      }
      points.push({ year, nominal: balance, real: balance / Math.pow(1 + inflation / 100, year) });
    }
    return points;
  }, [initial, monthly, monthlyRate, inflation, state.years]);

  const finalBalance = series[series.length - 1]?.nominal ?? initial;
  const finalReal = series[series.length - 1]?.real ?? initial;
  const totalMonths = state.years * 12;
  const totalContributions = initial + monthly * totalMonths;
  const growthEarned = Math.max(0, finalBalance - totalContributions);

  const yearTicks = useMemo(() => {
    const ticks: number[] = [];
    const step = state.years > 25 ? 10 : 5;
    for (let year = 0; year <= state.years; year += step) ticks.push(year);
    if (ticks[ticks.length - 1] !== state.years) ticks.push(state.years);
    return ticks;
  }, [state.years]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Compound growth</CardTitle>
          <CardDescription>Project long-term growth with monthly contributions.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="cg-initial">Initial investment</Label>
            <Input
              id="cg-initial"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="min-h-11"
              value={state.initial}
              onChange={(event) => setState((prev) => ({ ...prev, initial: event.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="cg-monthly">Monthly contribution</Label>
            <Input
              id="cg-monthly"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="min-h-11"
              value={state.monthly}
              onChange={(event) => setState((prev) => ({ ...prev, monthly: event.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="cg-years">Years</Label>
              <span className="text-sm text-muted-foreground tabular-nums">{state.years}</span>
            </div>
            <Slider
              id="cg-years"
              min={1}
              max={50}
              step={1}
              value={[state.years]}
              onValueChange={(value) => {
                const next = value[0];
                if (typeof next === 'number') setState((prev) => ({ ...prev, years: next }));
              }}
            />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="cg-return">Expected annual return</Label>
              <span className="text-sm text-muted-foreground tabular-nums">
                {state.annualReturn.toFixed(1)}%
              </span>
            </div>
            <Slider
              id="cg-return"
              min={0}
              max={15}
              step={0.5}
              value={[state.annualReturn]}
              onValueChange={(value) => {
                const next = value[0];
                if (typeof next === 'number') setState((prev) => ({ ...prev, annualReturn: next }));
              }}
            />
          </div>

          <div className="flex min-h-11 items-center justify-between gap-4">
            <Label htmlFor="cg-real" className="min-h-11 items-center">
              Show inflation-adjusted value
            </Label>
            <Switch
              id="cg-real"
              checked={state.showReal}
              onCheckedChange={(checked) => setState((prev) => ({ ...prev, showReal: checked }))}
              className="data-[state=checked]:bg-emerald-600 dark:data-[state=checked]:bg-emerald-500"
            />
          </div>

          {state.showReal && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="cg-inflation">Inflation rate (%)</Label>
              <Input
                id="cg-inflation"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                className="min-h-11"
                value={state.inflation}
                onChange={(event) => setState((prev) => ({ ...prev, inflation: event.target.value }))}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Projection</CardTitle>
          <CardDescription>Monthly compounding over {state.years} years.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {formatCurrency(finalBalance)}
            </span>
            <span className="text-sm text-muted-foreground">Final balance after {state.years} years</span>
          </div>

          <div className="flex flex-col gap-2">
            {state.showReal && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Value in today&apos;s money</span>
                <span className="font-medium tabular-nums">{formatCurrency(finalReal)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total contributions</span>
              <span className="font-medium tabular-nums">{formatCurrency(totalContributions)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Growth earned</span>
              <span className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCurrency(growthEarned)}
              </span>
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: 'var(--chart-2)' }} />
                Nominal
              </span>
              {state.showReal && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full" style={{ background: 'var(--chart-4)' }} />
                  In today&apos;s money
                </span>
              )}
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="year"
                    ticks={yearTicks}
                    tickFormatter={(value: number) => `Y${value + 1}`}
                    className="text-xs text-muted-foreground"
                    stroke="var(--muted-foreground)"
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(value: number) => compactCurrency.format(value)}
                    className="text-xs text-muted-foreground"
                    stroke="var(--muted-foreground)"
                    axisLine={false}
                    tickLine={false}
                    width={56}
                  />
                  <Tooltip content={<GrowthTooltip />} cursor={{ stroke: 'var(--muted-foreground)', strokeOpacity: 0.4 }} />
                  <Area
                    type="monotone"
                    dataKey="nominal"
                    name="Nominal"
                    stroke="var(--chart-2)"
                    fill="var(--chart-2)"
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                  {state.showReal && (
                    <Area
                      type="monotone"
                      dataKey="real"
                      name="In today's money"
                      stroke="var(--chart-4)"
                      fill="var(--chart-4)"
                      fillOpacity={0.12}
                      strokeWidth={2}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
