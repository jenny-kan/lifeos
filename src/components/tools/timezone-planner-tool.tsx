'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

interface ToolProps {
  initialState?: unknown;
  onStateChange?: (state: Record<string, unknown>) => void;
}

const FALLBACK_ZONES: string[] = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Stockholm',
  'Europe/Moscow',
  'Africa/Cairo',
  'Africa/Lagos',
  'Asia/Dubai',
  'Asia/Karachi',
  'Asia/Kolkata',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Australia/Sydney',
  'Pacific/Auckland',
  'Pacific/Honolulu',
];

const DEFAULT_ZONES = ['America/New_York', 'Europe/London', 'Asia/Tokyo'];

type SupportedValuesOfFn = (key: 'timeZone') => string[];

function getZoneList(): string[] {
  const intl = Intl as { supportedValuesOf?: SupportedValuesOfFn };
  if (typeof intl.supportedValuesOf === 'function') {
    try {
      const zones = intl.supportedValuesOf('timeZone');
      if (Array.isArray(zones) && zones.length > 0) return zones;
    } catch {
      // Fall back to the curated list below.
    }
  }
  return FALLBACK_ZONES;
}

const ZONE_LIST = getZoneList();

function localTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

function todayUtcIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function zoneLabel(zone: string): string {
  const tail = zone.includes('/') ? zone.slice(zone.lastIndexOf('/') + 1) : zone;
  return tail.replace(/_/g, ' ');
}

type ZoneStatus = 'working' | 'early' | 'late' | 'night';

function zoneStatus(hour: number): ZoneStatus {
  if (hour >= 9 && hour < 17) return 'working';
  if (hour >= 6 && hour < 9) return 'early';
  if (hour >= 17 && hour < 22) return 'late';
  return 'night';
}

const STATUS_META: Record<ZoneStatus, { label: string; className: string }> = {
  working: {
    label: 'Working hours',
    className: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  },
  early: {
    label: 'Early',
    className: 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400',
  },
  late: {
    label: 'Late',
    className: 'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400',
  },
  night: {
    label: 'Night',
    className: 'border-transparent bg-stone-500/15 text-stone-700 dark:text-stone-300',
  },
};

interface ZoneInfo {
  zone: string;
  label: string;
  time: string;
  dayOffset: number;
  status: ZoneStatus;
}

function getZoneInfo(zone: string, reference: Date, refYear: number, refMonth: number, refDay: number): ZoneInfo {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(reference);
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((item) => item.type === type)?.value ?? '';
  const hour = Number(part('hour'));
  const minute = Number(part('minute'));
  const localMs = Date.UTC(Number(part('year')), Number(part('month')) - 1, Number(part('day')));
  const refMs = Date.UTC(refYear, refMonth, refDay);
  const dayOffset = Math.round((localMs - refMs) / 86_400_000);
  return {
    zone,
    label: zoneLabel(zone),
    time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    dayOffset,
    status: zoneStatus(hour),
  };
}

interface Reference {
  year: number;
  month: number;
  day: number;
  date: Date;
}

function readRecord(value: unknown): Record<string, unknown> | null {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function readSavedZones(saved: Record<string, unknown> | null): string[] | null {
  if (!saved || !Array.isArray(saved.zones)) return null;
  const zones = saved.zones.filter(
    (zone): zone is string => typeof zone === 'string' && ZONE_LIST.includes(zone),
  );
  const unique = [...new Set(zones)].slice(0, 4);
  return unique.length > 0 ? unique : null;
}

function readSavedDate(saved: Record<string, unknown> | null): string | null {
  if (!saved || typeof saved.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(saved.date)) return null;
  return saved.date;
}

function readSavedMinutes(saved: Record<string, unknown> | null): number | null {
  if (!saved) return null;
  const parsed = typeof saved.minutes === 'number' ? saved.minutes : Number.NaN;
  if (!Number.isFinite(parsed)) return null;
  return Math.min(1439, Math.max(0, Math.round(parsed)));
}

function slotToClock(slot: number): string {
  const totalMinutes = slot * 15;
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;
}

interface OverlapWindow {
  startSlot: number;
  endSlot: number;
}

interface OverlapResult {
  windows: OverlapWindow[];
  bestSlot: { slot: number; inRange: number } | null;
}

export default function TimeZonePlannerTool({ initialState, onStateChange }: ToolProps) {
  const saved = useMemo(() => readRecord(initialState), [initialState]);
  const savedZones = useMemo(() => readSavedZones(saved), [saved]);
  const savedDate = useMemo(() => readSavedDate(saved), [saved]);
  const savedMinutes = useMemo(() => readSavedMinutes(saved), [saved]);

  const [zones, setZones] = useState<string[]>(() => savedZones ?? DEFAULT_ZONES);
  const [date, setDate] = useState<string>(() => savedDate ?? todayUtcIso());
  const [minutes, setMinutes] = useState<number>(() => savedMinutes ?? 540);

  const skipZoneInject = useRef(savedZones !== null);

  useEffect(() => {
    if (skipZoneInject.current) return;
    const local = localTimeZone();
    if (!local || !ZONE_LIST.includes(local)) return;
    // One-time post-hydration initialization: the browser time zone is not
    // known during SSR, so the local zone can only be injected after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setZones((prev) => (prev.includes(local) || prev.length >= 4 ? prev : [local, ...prev].slice(0, 4)));
  }, []);

  useEffect(() => {
    if (savedMinutes !== null) return;
    const now = new Date();
    const current = now.getUTCHours() * 60 + now.getUTCMinutes();
    const rounded = current % 15 === 0 ? current : (Math.floor(current / 15) + 1) * 15;
    // One-time post-hydration initialization: the wall-clock time is not
    // known during SSR, so the default slot can only be set after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinutes(Math.min(rounded, 1439));
  }, [savedMinutes]);

  const reportedState = useMemo<Record<string, unknown>>(() => ({ zones, date, minutes }), [zones, date, minutes]);

  useEffect(() => {
    if (!onStateChange) return;
    const id = window.setTimeout(() => onStateChange(reportedState), 400);
    return () => window.clearTimeout(id);
  }, [onStateChange, reportedState]);

  const reference = useMemo<Reference | null>(() => {
    const effectiveDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayUtcIso();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(effectiveDate);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    if (month < 0 || month > 11 || day < 1 || day > 31) return null;
    return {
      year,
      month,
      day,
      date: new Date(Date.UTC(year, month, day, Math.floor(minutes / 60), minutes % 60)),
    };
  }, [date, minutes]);

  const zoneInfos = useMemo(() => {
    if (!reference) return [];
    return zones.map((zone) => getZoneInfo(zone, reference.date, reference.year, reference.month, reference.day));
  }, [zones, reference]);

  const overlap = useMemo<OverlapResult>(() => {
    if (!reference || zones.length === 0) return { windows: [], bestSlot: null };
    const base = Date.UTC(reference.year, reference.month, reference.day);
    const inRange = zones.map((zone) => {
      const formatter = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', hourCycle: 'h23' });
      return Array.from({ length: 96 }, (_, slot) => {
        const instant = new Date(base + slot * 15 * 60_000);
        const hour = Number(formatter.formatToParts(instant).find((part) => part.type === 'hour')?.value);
        return hour >= 8 && hour < 18;
      });
    });
    const allIn = Array.from({ length: 96 }, (_, slot) => inRange.every((zone) => zone[slot] === true));
    const windows: OverlapWindow[] = [];
    let start = -1;
    for (let slot = 0; slot <= 96; slot++) {
      const ok = slot < 96 && allIn[slot];
      if (ok && start < 0) start = slot;
      if (!ok && start >= 0) {
        windows.push({ startSlot: start, endSlot: slot });
        start = -1;
      }
    }
    windows.sort(
      (a, b) => b.endSlot - b.startSlot - (a.endSlot - a.startSlot) || a.startSlot - b.startSlot,
    );
    let bestSlot: { slot: number; inRange: number } | null = null;
    for (let slot = 0; slot < 96; slot++) {
      const count = inRange.reduce((sum, zone) => sum + (zone[slot] ? 1 : 0), 0);
      if (bestSlot === null || count > bestSlot.inRange) bestSlot = { slot, inRange: count };
    }
    return { windows: windows.slice(0, 3), bestSlot };
  }, [zones, reference]);

  const clock = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

  const updateZone = (index: number, zone: string) => {
    setZones((prev) => prev.map((item, itemIndex) => (itemIndex === index ? zone : item)));
  };

  const removeZone = (index: number) => {
    setZones((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
  };

  const addZone = () => {
    setZones((prev) => {
      if (prev.length >= 4) return prev;
      const candidates = ['UTC', 'Europe/Berlin', 'Asia/Shanghai', 'Australia/Sydney', 'America/Chicago'];
      const next = candidates.find((candidate) => !prev.includes(candidate));
      return [...prev, next ?? 'UTC'];
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Time zone planner</CardTitle>
          <CardDescription>Compare up to four locations around a UTC reference time.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            {zones.map((zone, index) => (
              <div key={`${zone}-${index}`} className="flex flex-col gap-2">
                <Label htmlFor={`tzp-zone-${index}`} className="text-xs text-muted-foreground">
                  Time zone {index + 1}
                </Label>
                <div className="flex items-center gap-2">
                  <Select value={zone} onValueChange={(value) => updateZone(index, value)}>
                    <SelectTrigger id={`tzp-zone-${index}`} className="min-h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ZONE_LIST.map((candidate) => (
                        <SelectItem
                          key={candidate}
                          value={candidate}
                          disabled={zones.some((item, itemIndex) => item === candidate && itemIndex !== index)}
                        >
                          {candidate.replace(/_/g, ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0"
                    aria-label={`Remove ${zoneLabel(zone)}`}
                    onClick={() => removeZone(index)}
                  >
                    <X />
                  </Button>
                </div>
              </div>
            ))}
            <Button
              variant="outline"
              onClick={addZone}
              disabled={zones.length >= 4}
              className="min-h-11 w-full sm:w-auto"
            >
              <Plus />
              Add time zone
            </Button>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="tzp-date">Reference date</Label>
            <Input
              id="tzp-date"
              type="date"
              className="min-h-11"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="tzp-time">Time (UTC)</Label>
              <span className="text-sm text-muted-foreground tabular-nums">{clock}</span>
            </div>
            <Slider
              id="tzp-time"
              min={0}
              max={1439}
              step={15}
              value={[minutes]}
              onValueChange={(value) => {
                const next = value[0];
                if (typeof next === 'number') setMinutes(next);
              }}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-6">
        {zoneInfos.length === 0 ? (
          <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
            Add a time zone to compare.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {zoneInfos.map((info) => {
              const status = STATUS_META[info.status];
              return (
                <Card key={info.zone} className="gap-2 py-4">
                  <CardContent className="flex flex-col gap-2 px-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium" title={info.zone}>
                        {info.label}
                      </span>
                      <Badge className={cn('shrink-0', status.className)}>{status.label}</Badge>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-3xl font-semibold tracking-tight tabular-nums">{info.time}</span>
                      {info.dayOffset !== 0 && (
                        <span className="text-xs text-muted-foreground">
                          {info.dayOffset > 0 ? '+1 day' : '-1 day'}
                        </span>
                      )}
                    </div>
                    <span className="truncate text-xs text-muted-foreground">{info.zone}</span>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {zones.length > 0 && (
          <div className="rounded-xl border bg-muted/30 p-4">
            {overlap.windows.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">Best overlap</span>
                {overlap.windows.map((window) => (
                  <Badge
                    key={`${window.startSlot}-${window.endSlot}`}
                    variant="outline"
                    className="rounded-full tabular-nums"
                  >
                    {slotToClock(window.startSlot)}-{slotToClock(window.endSlot)} UTC
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No overlap within reasonable hours (8:00-18:00 local) — the closest compromise is{' '}
                {overlap.bestSlot
                  ? `${slotToClock(overlap.bestSlot.slot)} UTC (${overlap.bestSlot.inRange} of ${zones.length} zones in range)`
                  : 'unavailable'}
                .
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
