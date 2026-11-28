'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TriangleAlert } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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

interface SavingsState {
  goalName: string;
  target: string;
  current: string;
  monthly: string;
  apy: number;
  targetDate: string;
}

const DEFAULT_STATE: SavingsState = {
  goalName: 'Emergency fund',
  target: '10000',
  current: '1200',
  monthly: '250',
  apy: 4,
  targetDate: '',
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

function readMonth(value: unknown, fallback: string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)) return value;
  return fallback;
}

function readApy(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(10, Math.max(0, parsed));
}

function mergeInitialState(initialState: unknown): SavingsState {
  const raw = readRecord(initialState);
  if (!raw) return { ...DEFAULT_STATE };
  return {
    goalName: typeof raw.goalName === 'string' && raw.goalName.trim() !== '' ? raw.goalName : DEFAULT_STATE.goalName,
    target: readNumericString(raw.target, DEFAULT_STATE.target),
    current: readNumericString(raw.current, DEFAULT_STATE.current),
    monthly: readNumericString(raw.monthly, DEFAULT_STATE.monthly),
    apy: readApy(raw.apy, DEFAULT_STATE.apy),
    targetDate: readMonth(raw.targetDate, DEFAULT_STATE.targetDate),
  };
}

function parseAmount(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

interface ProjectionPoint {
  month: number;
  balance: number;
}

interface Projection {
  points: ProjectionPoint[];
  monthsToGoal: number;
  finalBalance: number;
}

function projectSavings(current: number, monthly: number, monthlyRate: number, target: number): Projection {
  const points: ProjectionPoint[] = [{ month: 0, balance: current }];
  if (target > 0 && current >= target) {
    return { points, monthsToGoal: 0, finalBalance: current };
  }
  const maxMonths = monthly <= 0 && monthlyRate <= 0 ? 12 : 360;
  let balance = current;
  let monthsToGoal = -1;
  for (let month = 1; month <= maxMonths; month++) {
    balance = balance * (1 + monthlyRate) + monthly;
    points.push({ month, balance });
    if (target > 0 && balance >= target) {
      monthsToGoal = month;
      break;
    }
  }
  return { points, monthsToGoal, finalBalance: balance };
}

function requiredMonthly(current: number, target: number, monthlyRate: number, months: number): number {
  if (target <= current) return 0;
  if (months <= 0) return Number.POSITIVE_INFINITY;
  const growth = Math.pow(1 + monthlyRate, months);
  const need = target - current * growth;
  if (need <= 0) return 0;
  if (monthlyRate === 0) return need / months;
  return (need * monthlyRate) / (growth - 1);
}

function addMonthsUtc(base: Date, months: number): Date {
  return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + months, base.getUTCDate()));
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function SavingsTooltip({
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

export default function SavingsGoalTool({ initialState, onStateChange }: ToolProps) {
  const [state, setState] = useState<SavingsState>(() => mergeInitialState(initialState));

  const reportedState = useMemo<Record<string, unknown>>(() => ({ ...state }), [state]);

  useEffect(() => {
    if (!onStateChange) return;
    const id = window.setTimeout(() => onStateChange(reportedState), 400);
    return () => window.clearTimeout(id);
  }, [onStateChange, reportedState]);

  const target = parseAmount(state.target);
  const current = parseAmount(state.current);
  const monthly = parseAmount(state.monthly);
  const monthlyRate = state.apy / 100 / 12;

  const projection = useMemo(
    () => projectSavings(current, monthly, monthlyRate, target),
    [current, monthly, monthlyRate, target],
  );

  const now = useMemo(() => new Date(), []);

  const reached = projection.monthsToGoal === 0;
  const unreached = projection.monthsToGoal < 0;
  const months = unreached ? 360 : projection.monthsToGoal;
  const contributed = monthly * months;
  const interestEarned = Math.max(0, projection.finalBalance - current - contributed);
  const completionDate = !reached && !unreached ? addMonthsUtc(now, projection.monthsToGoal) : null;

  const deadline = useMemo(() => {
    if (!state.targetDate) return null;
    const match = /^(\d{4})-(\d{2})$/.exec(state.targetDate);
    if (!match) return null;
    const year = Number(match[1]);
    const monthIndex = Number(match[2]) - 1;
    const monthsFromNow = (year - now.getUTCFullYear()) * 12 + (monthIndex - now.getUTCMonth());
    return { year, monthIndex, monthsFromNow };
  }, [state.targetDate, now]);

  const required = deadline && deadline.monthsFromNow > 0
    ? requiredMonthly(current, target, monthlyRate, deadline.monthsFromNow)
    : null;
  const requiredExceeds = required !== null && Number.isFinite(required) && required > monthly && required > 0;

  const yearTicks = useMemo(() => {
    const lastMonth = projection.points[projection.points.length - 1]?.month ?? 0;
    const ticks: number[] = [];
    for (let m = 0; m <= lastMonth; m += 12) ticks.push(m);
    return ticks;
  }, [projection.points]);

  const showAlert = monthly <= 0 && state.apy <= 0 && !reached;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Savings goal</CardTitle>
          <CardDescription>Project how long it takes to reach your target.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="sg-name">Goal name</Label>
            <Input
              id="sg-name"
              type="text"
              className="min-h-11"
              value={state.goalName}
              onChange={(event) => setState((prev) => ({ ...prev, goalName: event.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="sg-target">Target amount</Label>
            <Input
              id="sg-target"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="min-h-11"
              value={state.target}
              onChange={(event) => setState((prev) => ({ ...prev, target: event.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="sg-current">Current savings</Label>
            <Input
              id="sg-current"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              className="min-h-11"
              value={state.current}
              onChange={(event) => setState((prev) => ({ ...prev, current: event.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="sg-monthly">Monthly contribution</Label>
            <Input
              id="sg-monthly"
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
              <Label htmlFor="sg-apy">Annual yield (APY)</Label>
              <span className="text-sm text-muted-foreground tabular-nums">{state.apy.toFixed(1)}%</span>
            </div>
            <Slider
              id="sg-apy"
              min={0}
              max={10}
              step={0.1}
              value={[state.apy]}
              onValueChange={(value) => {
                const next = value[0];
                if (typeof next === 'number') setState((prev) => ({ ...prev, apy: next }));
              }}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="sg-date">Target date (optional)</Label>
            <Input
              id="sg-date"
              type="month"
              className="min-h-11"
              value={state.targetDate}
              onChange={(event) => setState((prev) => ({ ...prev, targetDate: event.target.value }))}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Projection</CardTitle>
          <CardDescription>
            {reached
              ? `Goal "${state.goalName}" is already fully funded.`
              : 'Based on your contribution plan and compound yield.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {showAlert && (
            <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-300">
              <TriangleAlert />
              <AlertTitle>No progress without contributions</AlertTitle>
              <AlertDescription>
                Add a monthly contribution or annual yield to project your progress.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-1">
            <span className="text-3xl font-semibold tracking-tight">
              {reached
                ? 'Goal already reached'
                : unreached
                  ? '30+ years'
                  : `${projection.monthsToGoal} ${projection.monthsToGoal === 1 ? 'month' : 'months'}`}
            </span>
            <span className="text-sm text-muted-foreground">
              {reached ? `Target for "${state.goalName}"` : `to fully fund "${state.goalName}"`}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Projected completion</span>
              <span className="font-medium">
                {completionDate ? dateFormat.format(completionDate) : reached ? 'Today' : 'Beyond 30 years'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total contributed</span>
              <span className="font-medium tabular-nums">{formatCurrency(contributed)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Interest earned</span>
              <span className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatCurrency(interestEarned)}
              </span>
            </div>
          </div>

          {deadline && (
            <>
              <Separator />
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Deadline</span>
                  <span className="font-medium">
                    {new Intl.DateTimeFormat('en-US', {
                      month: 'long',
                      year: 'numeric',
                      timeZone: 'UTC',
                    }).format(new Date(Date.UTC(deadline.year, deadline.monthIndex, 1)))}
                  </span>
                </div>
                {deadline.monthsFromNow <= 0 ? (
                  <p className="text-sm text-amber-600 dark:text-amber-400">Target date is in the past.</p>
                ) : (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Required monthly contribution</span>
                    <span
                      className={
                        requiredExceeds
                          ? 'font-medium tabular-nums text-amber-600 dark:text-amber-400'
                          : 'font-medium tabular-nums'
                      }
                    >
                      {required !== null && Number.isFinite(required) ? formatCurrency(required) : '—'}
                    </span>
                  </div>
                )}
                {requiredExceeds && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    Above your current {formatCurrency(monthly)} monthly contribution.
                  </p>
                )}
              </div>
            </>
          )}

          <Separator />

          {projection.points.length > 1 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={projection.points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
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
                  <Tooltip content={<SavingsTooltip />} cursor={{ stroke: 'var(--muted-foreground)', strokeOpacity: 0.4 }} />
                  {!reached && target > 0 && (
                    <ReferenceLine y={target} stroke="var(--chart-5)" strokeDasharray="6 3" ifOverflow="extendDomain" />
                  )}
                  <Area
                    type="monotone"
                    dataKey="balance"
                    name="Balance"
                    stroke="var(--chart-2)"
                    fill="var(--chart-2)"
                    fillOpacity={0.15}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
              Goal already reached — nothing left to project.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
