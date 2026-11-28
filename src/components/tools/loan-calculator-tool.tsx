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
import { formatCurrency } from '@/lib/format';

interface ToolProps {
  initialState?: unknown;
  onStateChange?: (state: Record<string, unknown>) => void;
}

interface LoanState {
  amount: string;
  rate: string;
  years: number;
  extra: string;
}

const DEFAULT_STATE: LoanState = {
  amount: '250000',
  rate: '6.5',
  years: 30,
  extra: '0',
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

function readYears(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(40, Math.max(1, Math.round(parsed)));
}

function mergeInitialState(initialState: unknown): LoanState {
  const raw = readRecord(initialState);
  if (!raw) return { ...DEFAULT_STATE };
  return {
    amount: readNumericString(raw.amount, DEFAULT_STATE.amount),
    rate: readNumericString(raw.rate, DEFAULT_STATE.rate),
    years: readYears(raw.years, DEFAULT_STATE.years),
    extra: readNumericString(raw.extra, DEFAULT_STATE.extra),
  };
}

function parseAmount(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

interface SchedulePoint {
  month: number;
  balance: number;
  interest: number;
}

interface Schedule {
  points: SchedulePoint[];
  totalInterest: number;
  months: number;
}

function buildSchedule(principal: number, monthlyRate: number, payment: number, extra: number): Schedule {
  const points: SchedulePoint[] = [{ month: 0, balance: principal, interest: 0 }];
  let balance = principal;
  let cumulativeInterest = 0;
  let months = 0;
  const cap = 12 * 100;
  const installment = payment + extra;
  while (balance > 0.005 && months < cap) {
    months += 1;
    const interest = balance * monthlyRate;
    cumulativeInterest += interest;
    const due = balance + interest;
    const paid = Math.min(installment, due);
    balance = due - paid;
    if (balance < 0.005) balance = 0;
    points.push({ month: months, balance, interest: cumulativeInterest });
  }
  return { points, totalInterest: cumulativeInterest, months };
}

function formatYearsMonths(totalMonths: number): string {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  if (months > 0 || years === 0) parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
  return parts.join(' ');
}

function LoanTooltip({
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
      <div className="mb-1 font-medium">Month {label}</div>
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

export default function LoanCalculatorTool({ initialState, onStateChange }: ToolProps) {
  const [state, setState] = useState<LoanState>(() => mergeInitialState(initialState));

  const reportedState = useMemo<Record<string, unknown>>(() => ({ ...state }), [state]);

  useEffect(() => {
    if (!onStateChange) return;
    const id = window.setTimeout(() => onStateChange(reportedState), 400);
    return () => window.clearTimeout(id);
  }, [onStateChange, reportedState]);

  const principal = parseAmount(state.amount);
  const rate = parseAmount(state.rate);
  const extra = parseAmount(state.extra);
  const termMonths = state.years * 12;
  const monthlyRate = rate / 100 / 12;

  const basePayment =
    termMonths > 0
      ? monthlyRate === 0
        ? principal / termMonths
        : (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -termMonths))
      : 0;

  const baseSchedule = useMemo(
    () => buildSchedule(principal, monthlyRate, basePayment, 0),
    [principal, monthlyRate, basePayment],
  );
  const extraSchedule = useMemo(
    () => buildSchedule(principal, monthlyRate, basePayment, extra),
    [principal, monthlyRate, basePayment, extra],
  );

  const monthsSaved = Math.max(0, baseSchedule.months - extraSchedule.months);
  const interestSaved = Math.max(0, baseSchedule.totalInterest - extraSchedule.totalInterest);

  const yearTicks = useMemo(() => {
    const lastMonth = extraSchedule.points[extraSchedule.points.length - 1]?.month ?? 0;
    const ticks: number[] = [];
    for (let m = 0; m <= lastMonth; m += 12) ticks.push(m);
    return ticks;
  }, [extraSchedule.points]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Loan details</CardTitle>
          <CardDescription>Model an amortizing loan and the effect of extra payments.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="lc-amount">Loan amount</Label>
            <Input
              id="lc-amount"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="min-h-11"
              value={state.amount}
              onChange={(event) => setState((prev) => ({ ...prev, amount: event.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="lc-rate">Annual interest rate (%)</Label>
            <Input
              id="lc-rate"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="min-h-11"
              value={state.rate}
              onChange={(event) => setState((prev) => ({ ...prev, rate: event.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="lc-years">Term (years)</Label>
              <span className="text-sm text-muted-foreground tabular-nums">{state.years}</span>
            </div>
            <Slider
              id="lc-years"
              min={1}
              max={40}
              step={1}
              value={[state.years]}
              onValueChange={(value) => {
                const next = value[0];
                if (typeof next === 'number') setState((prev) => ({ ...prev, years: next }));
              }}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="lc-extra">Extra monthly payment</Label>
            <Input
              id="lc-extra"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="min-h-11"
              value={state.extra}
              onChange={(event) => setState((prev) => ({ ...prev, extra: event.target.value }))}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Amortization</CardTitle>
          <CardDescription>Standard amortization with month-by-month payoff simulation.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {formatCurrency(basePayment)}
            </span>
            <span className="text-sm text-muted-foreground">Monthly payment (principal and interest)</span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total interest (base loan)</span>
              <span className="font-medium tabular-nums">{formatCurrency(baseSchedule.totalInterest)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Payoff time (base loan)</span>
              <span className="font-medium">{formatYearsMonths(baseSchedule.months)}</span>
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">With your extra payment</span>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Payoff time</span>
              <span className="font-medium">{formatYearsMonths(extraSchedule.months)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Time saved</span>
              <span className="font-medium">
                {monthsSaved > 0 ? formatYearsMonths(monthsSaved) : 'None'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total interest saved</span>
              <span className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCurrency(interestSaved)}
              </span>
            </div>
          </div>

          <Separator />

          <div className="h-72">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={extraSchedule.points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="month"
                  ticks={yearTicks}
                  tickFormatter={(value: number) => `Y${Math.floor(value / 12) + 1}`}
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
                <Tooltip content={<LoanTooltip />} cursor={{ stroke: 'var(--muted-foreground)', strokeOpacity: 0.4 }} />
                <Area
                  type="monotone"
                  dataKey="balance"
                  name="Remaining balance"
                  stroke="var(--chart-1)"
                  fill="var(--chart-1)"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="interest"
                  name="Interest paid"
                  stroke="var(--chart-4)"
                  fill="var(--chart-4)"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
