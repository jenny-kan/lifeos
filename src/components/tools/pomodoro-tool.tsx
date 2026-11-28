'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

interface ToolProps {
  initialState?: unknown;
  onStateChange?: (state: Record<string, unknown>) => void;
}

type Phase = 'focus' | 'break';

const RING_SIZE = 220;
const RING_STROKE = 10;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function readRecord(value: unknown): Record<string, unknown> | null {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function readBoundedInt(value: unknown, min: number, max: number, fallback: number): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function formatClock(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function PomodoroTool({ initialState, onStateChange }: ToolProps) {
  const saved = useMemo(() => readRecord(initialState), [initialState]);

  const [focusMinutes, setFocusMinutes] = useState(() => readBoundedInt(saved?.focusMinutes, 5, 60, 25));
  const [breakMinutes, setBreakMinutes] = useState(() => readBoundedInt(saved?.breakMinutes, 1, 30, 5));
  const [phase, setPhase] = useState<Phase>('focus');
  const [running, setRunning] = useState(false);
  const [phaseEnd, setPhaseEnd] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(() => focusMinutes * 60_000);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [streak, setStreak] = useState(0);
  const [focusMinutesToday, setFocusMinutesToday] = useState(0);

  const reportedState = useMemo<Record<string, unknown>>(
    () => ({ focusMinutes, breakMinutes }),
    [focusMinutes, breakMinutes],
  );

  useEffect(() => {
    if (!onStateChange) return;
    const id = window.setTimeout(() => onStateChange(reportedState), 400);
    return () => window.clearTimeout(id);
  }, [onStateChange, reportedState]);

  const advancePhase = useCallback(() => {
    const nextPhase: Phase = phase === 'focus' ? 'break' : 'focus';
    const nextDuration = (nextPhase === 'focus' ? focusMinutes : breakMinutes) * 60_000;
    if (phase === 'focus') {
      setSessionsCompleted((count) => count + 1);
      setStreak((count) => count + 1);
      setFocusMinutesToday((minutes) => minutes + focusMinutes);
    }
    setPhase(nextPhase);
    setRemainingMs(nextDuration);
    setPhaseEnd(Date.now() + nextDuration);
  }, [phase, focusMinutes, breakMinutes]);

  useEffect(() => {
    if (!running || phaseEnd === null) return;
    const tick = () => {
      const remaining = phaseEnd - Date.now();
      if (remaining <= 0) {
        advancePhase();
      } else {
        setRemainingMs(remaining);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [running, phaseEnd, advancePhase]);

  const toggleRunning = () => {
    if (running) {
      setRunning(false);
      setPhaseEnd(null);
    } else {
      setPhaseEnd(Date.now() + Math.max(0, remainingMs));
      setRunning(true);
    }
  };

  const resetTimer = () => {
    setRunning(false);
    setPhaseEnd(null);
    setPhase('focus');
    setRemainingMs(focusMinutes * 60_000);
    setStreak(0);
  };

  const skipPhase = () => {
    const nextPhase: Phase = phase === 'focus' ? 'break' : 'focus';
    const nextDuration = (nextPhase === 'focus' ? focusMinutes : breakMinutes) * 60_000;
    setPhase(nextPhase);
    setRemainingMs(nextDuration);
    setPhaseEnd(running ? Date.now() + nextDuration : null);
  };

  const phaseTotalMs = (phase === 'focus' ? focusMinutes : breakMinutes) * 60_000;
  const progress = phaseTotalMs > 0 ? Math.min(1, Math.max(0, remainingMs / phaseTotalMs)) : 0;
  const clock = formatClock(remainingMs);

  const stats = [
    { label: 'Focus minutes today', value: String(focusMinutesToday) },
    { label: 'Sessions completed', value: String(sessionsCompleted) },
    { label: 'Current streak', value: String(streak) },
  ];

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle>Pomodoro timer</CardTitle>
        <CardDescription>Alternate focus and break blocks. Phases auto-start.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="pt-focus">Focus minutes</Label>
              <span className="text-sm text-muted-foreground tabular-nums">{focusMinutes}</span>
            </div>
            <Slider
              id="pt-focus"
              min={5}
              max={60}
              step={1}
              value={[focusMinutes]}
              disabled={running}
              onValueChange={(value) => {
                const next = value[0];
                if (typeof next !== 'number') return;
                setFocusMinutes(next);
                if (!running && phase === 'focus') setRemainingMs(next * 60_000);
              }}
            />
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="pt-break">Break minutes</Label>
              <span className="text-sm text-muted-foreground tabular-nums">{breakMinutes}</span>
            </div>
            <Slider
              id="pt-break"
              min={1}
              max={30}
              step={1}
              value={[breakMinutes]}
              disabled={running}
              onValueChange={(value) => {
                const next = value[0];
                if (typeof next !== 'number') return;
                setBreakMinutes(next);
                if (!running && phase === 'break') setRemainingMs(next * 60_000);
              }}
            />
          </div>
        </div>

        <div className="relative mx-auto" style={{ width: RING_SIZE, height: RING_SIZE }}>
          <svg
            width={RING_SIZE}
            height={RING_SIZE}
            viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
            role="img"
            aria-label={`${phase === 'focus' ? 'Focus' : 'Break'} phase, ${clock} remaining`}
          >
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="var(--muted)"
              strokeWidth={RING_STROKE}
            />
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
              className={cn(
                'transition-[stroke-dashoffset] duration-300 ease-linear',
                phase === 'focus'
                  ? 'text-emerald-600 dark:text-emerald-500'
                  : 'text-amber-500 dark:text-amber-400',
              )}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <Badge
              className={
                phase === 'focus'
                  ? 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400'
              }
            >
              {phase === 'focus' ? 'Focus' : 'Break'}
            </Badge>
            <span className="text-5xl font-semibold tabular-nums tracking-tight">{clock}</span>
            <span className="text-xs text-muted-foreground">Session {sessionsCompleted + 1} today</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            onClick={resetTimer}
            className="min-h-11"
            aria-label="Reset timer"
          >
            <RotateCcw />
            Reset
          </Button>
          <Button
            onClick={toggleRunning}
            className="min-h-11 bg-emerald-600 text-white hover:bg-emerald-600/90 dark:bg-emerald-500 dark:text-white dark:hover:bg-emerald-500/90"
          >
            {running ? <Pause /> : <Play />}
            {running ? 'Pause' : 'Start'}
          </Button>
          <Button variant="ghost" onClick={skipPhase} className="min-h-11" aria-label="Skip phase">
            <SkipForward />
            Skip
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-1 rounded-lg border p-3 text-center">
              <span className="text-lg font-semibold tabular-nums">{stat.value}</span>
              <span className="text-xs text-muted-foreground">{stat.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
