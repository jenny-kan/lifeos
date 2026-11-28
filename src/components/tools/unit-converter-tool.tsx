'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';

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
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ToolProps {
  initialState?: unknown;
  onStateChange?: (state: Record<string, unknown>) => void;
}

interface UnitDef {
  id: string;
  label: string;
  factor: number;
}

type CategoryId = 'length' | 'weight' | 'volume' | 'temperature' | 'data' | 'speed';

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'length', label: 'Length' },
  { id: 'weight', label: 'Weight' },
  { id: 'volume', label: 'Volume' },
  { id: 'temperature', label: 'Temperature' },
  { id: 'data', label: 'Data' },
  { id: 'speed', label: 'Speed' },
];

const UNITS: Record<Exclude<CategoryId, 'temperature'>, UnitDef[]> = {
  length: [
    { id: 'km', label: 'Kilometer (km)', factor: 1000 },
    { id: 'm', label: 'Meter (m)', factor: 1 },
    { id: 'cm', label: 'Centimeter (cm)', factor: 0.01 },
    { id: 'mm', label: 'Millimeter (mm)', factor: 0.001 },
    { id: 'mi', label: 'Mile (mi)', factor: 1609.344 },
    { id: 'yd', label: 'Yard (yd)', factor: 0.9144 },
    { id: 'ft', label: 'Foot (ft)', factor: 0.3048 },
    { id: 'in', label: 'Inch (in)', factor: 0.0254 },
  ],
  weight: [
    { id: 't', label: 'Metric ton (t)', factor: 1000 },
    { id: 'kg', label: 'Kilogram (kg)', factor: 1 },
    { id: 'g', label: 'Gram (g)', factor: 0.001 },
    { id: 'lb', label: 'Pound (lb)', factor: 0.45359237 },
    { id: 'oz', label: 'Ounce (oz)', factor: 0.028349523 },
    { id: 'st', label: 'Stone (st)', factor: 6.35029318 },
  ],
  volume: [
    { id: 'm3', label: 'Cubic meter (m3)', factor: 1000 },
    { id: 'L', label: 'Liter (L)', factor: 1 },
    { id: 'ml', label: 'Milliliter (ml)', factor: 0.001 },
    { id: 'gal', label: 'US gallon (gal)', factor: 3.785411784 },
    { id: 'qt', label: 'US quart (qt)', factor: 0.946352946 },
    { id: 'pt', label: 'US pint (pt)', factor: 0.473176473 },
    { id: 'cup', label: 'US cup (cup)', factor: 0.2365882365 },
    { id: 'floz', label: 'US fluid ounce (fl oz)', factor: 0.0295735296 },
  ],
  data: [
    { id: 'B', label: 'Byte (B)', factor: 1 / 1048576 },
    { id: 'KB', label: 'Kilobyte (KB)', factor: 1 / 1024 },
    { id: 'MB', label: 'Megabyte (MB)', factor: 1 },
    { id: 'GB', label: 'Gigabyte (GB)', factor: 1024 },
    { id: 'TB', label: 'Terabyte (TB)', factor: 1048576 },
    { id: 'PB', label: 'Petabyte (PB)', factor: 1073741824 },
  ],
  speed: [
    { id: 'm/s', label: 'Meters per second (m/s)', factor: 1 },
    { id: 'km/h', label: 'Kilometers per hour (km/h)', factor: 0.277778 },
    { id: 'mph', label: 'Miles per hour (mph)', factor: 0.44704 },
    { id: 'ft/s', label: 'Feet per second (ft/s)', factor: 0.3048 },
    { id: 'kn', label: 'Knot (kn)', factor: 0.514444 },
  ],
};

const TEMPERATURE_UNITS: UnitDef[] = [
  { id: 'C', label: 'Celsius (C)', factor: 1 },
  { id: 'F', label: 'Fahrenheit (F)', factor: 1 },
  { id: 'K', label: 'Kelvin (K)', factor: 1 },
];

const DEFAULT_SELECTION: Record<CategoryId, { from: string; to: string }> = {
  length: { from: 'm', to: 'ft' },
  weight: { from: 'kg', to: 'lb' },
  volume: { from: 'L', to: 'gal' },
  temperature: { from: 'C', to: 'F' },
  data: { from: 'GB', to: 'MB' },
  speed: { from: 'km/h', to: 'mph' },
};

interface Preset {
  label: string;
  value: string;
  from: string;
  to: string;
}

const PRESETS: Record<CategoryId, Preset[]> = {
  length: [
    { label: '1 m to ft', value: '1', from: 'm', to: 'ft' },
    { label: '1 km to mi', value: '1', from: 'km', to: 'mi' },
    { label: '1 ft to in', value: '1', from: 'ft', to: 'in' },
    { label: '100 cm to m', value: '100', from: 'cm', to: 'm' },
  ],
  weight: [
    { label: '1 kg to lb', value: '1', from: 'kg', to: 'lb' },
    { label: '1 lb to g', value: '1', from: 'lb', to: 'g' },
    { label: '1 st to lb', value: '1', from: 'st', to: 'lb' },
    { label: '250 g to oz', value: '250', from: 'g', to: 'oz' },
  ],
  volume: [
    { label: '1 gal to L', value: '1', from: 'gal', to: 'L' },
    { label: '1 L to cup', value: '1', from: 'L', to: 'cup' },
    { label: '500 ml to fl oz', value: '500', from: 'ml', to: 'floz' },
    { label: '1 cup to ml', value: '1', from: 'cup', to: 'ml' },
  ],
  temperature: [
    { label: '25 C to F', value: '25', from: 'C', to: 'F' },
    { label: '98.6 F to C', value: '98.6', from: 'F', to: 'C' },
    { label: '0 C to K', value: '0', from: 'C', to: 'K' },
    { label: '100 C to F', value: '100', from: 'C', to: 'F' },
  ],
  data: [
    { label: '1 GB to MB', value: '1', from: 'GB', to: 'MB' },
    { label: '1 TB to GB', value: '1', from: 'TB', to: 'GB' },
    { label: '1024 KB to MB', value: '1024', from: 'KB', to: 'MB' },
    { label: '1 MB to KB', value: '1', from: 'MB', to: 'KB' },
  ],
  speed: [
    { label: '100 km/h to mph', value: '100', from: 'km/h', to: 'mph' },
    { label: '60 mph to km/h', value: '60', from: 'mph', to: 'km/h' },
    { label: '10 m/s to km/h', value: '10', from: 'm/s', to: 'km/h' },
    { label: '1 kn to km/h', value: '1', from: 'kn', to: 'km/h' },
  ],
};

function unitsFor(category: CategoryId): UnitDef[] {
  return category === 'temperature' ? TEMPERATURE_UNITS : UNITS[category];
}

function convert(value: number, from: string, to: string, category: CategoryId): number {
  if (category === 'temperature') {
    const celsius = from === 'C' ? value : from === 'F' ? ((value - 32) * 5) / 9 : value - 273.15;
    if (to === 'C') return celsius;
    if (to === 'F') return (celsius * 9) / 5 + 32;
    return celsius + 273.15;
  }
  const fromUnit = UNITS[category].find((unit) => unit.id === from);
  const toUnit = UNITS[category].find((unit) => unit.id === to);
  if (!fromUnit || !toUnit) return Number.NaN;
  return (value * fromUnit.factor) / toUnit.factor;
}

const sigFormat = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6 });

function formatResult(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return sigFormat.format(value);
}

function readRecord(value: unknown): Record<string, unknown> | null {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function readCategory(value: unknown, fallback: CategoryId): CategoryId {
  return CATEGORIES.some((category) => category.id === value) ? (value as CategoryId) : fallback;
}

function readUnit(value: unknown, category: CategoryId, key: 'from' | 'to'): string {
  if (typeof value !== 'string') return DEFAULT_SELECTION[category][key];
  return unitsFor(category).some((unit) => unit.id === value)
    ? value
    : DEFAULT_SELECTION[category][key];
}

function readValueString(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

interface ConverterState {
  category: CategoryId;
  value: string;
  from: string;
  to: string;
}

function mergeInitialState(initialState: unknown): ConverterState {
  const raw = readRecord(initialState);
  if (!raw) {
    return {
      category: 'length',
      value: '1',
      from: DEFAULT_SELECTION.length.from,
      to: DEFAULT_SELECTION.length.to,
    };
  }
  const category = readCategory(raw.category, 'length');
  return {
    category,
    value: readValueString(raw.value, '1'),
    from: readUnit(raw.from, category, 'from'),
    to: readUnit(raw.to, category, 'to'),
  };
}

export default function UnitConverterTool({ initialState, onStateChange }: ToolProps) {
  const [state, setState] = useState<ConverterState>(() => mergeInitialState(initialState));
  const [unitMemory, setUnitMemory] = useState<Partial<Record<CategoryId, { from: string; to: string }>>>({});

  const reportedState = useMemo<Record<string, unknown>>(() => ({ ...state }), [state]);

  useEffect(() => {
    if (!onStateChange) return;
    const id = window.setTimeout(() => onStateChange(reportedState), 400);
    return () => window.clearTimeout(id);
  }, [onStateChange, reportedState]);

  const units = unitsFor(state.category);
  const fromUnit = units.find((unit) => unit.id === state.from) ?? units[0];
  const toUnit = units.find((unit) => unit.id === state.to) ?? units[1] ?? units[0];

  const parsedValue = state.value.trim() === '' ? Number.NaN : Number(state.value);
  const converted = Number.isFinite(parsedValue)
    ? convert(parsedValue, fromUnit.id, toUnit.id, state.category)
    : Number.NaN;
  const rate = convert(1, fromUnit.id, toUnit.id, state.category);

  const changeCategory = (category: CategoryId) => {
    if (category === state.category) return;
    setUnitMemory((prev) => ({ ...prev, [state.category]: { from: state.from, to: state.to } }));
    const remembered = unitMemory[category];
    const defaults = DEFAULT_SELECTION[category];
    setState({
      category,
      value: state.value,
      from: remembered?.from ?? defaults.from,
      to: remembered?.to ?? defaults.to,
    });
  };

  const swapUnits = () => {
    setState((prev) => ({ ...prev, from: prev.to, to: prev.from }));
  };

  const applyPreset = (preset: Preset) => {
    setState((prev) => ({ ...prev, value: preset.value, from: preset.from, to: preset.to }));
  };

  return (
    <Card className="mx-auto w-full max-w-4xl">
      <CardHeader>
        <CardTitle>Unit converter</CardTitle>
        <CardDescription>Convert between common units across six categories.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <Tabs value={state.category} onValueChange={(value) => changeCategory(value as CategoryId)}>
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6">
            {CATEGORIES.map((category) => (
              <TabsTrigger key={category.id} value={category.id}>
                {category.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="uc-value">Value</Label>
              <Input
                id="uc-value"
                type="number"
                inputMode="decimal"
                step="any"
                className="min-h-11"
                value={state.value}
                onChange={(event) => setState((prev) => ({ ...prev, value: event.target.value }))}
              />
            </div>

            <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
              <div className="flex flex-col gap-2">
                <Label htmlFor="uc-from">From</Label>
                <Select
                  value={fromUnit.id}
                  onValueChange={(value) => setState((prev) => ({ ...prev, from: value }))}
                >
                  <SelectTrigger id="uc-from" className="min-h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {units.map((unit) => (
                      <SelectItem key={unit.id} value={unit.id}>
                        {unit.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                variant="outline"
                onClick={swapUnits}
                className="size-11 justify-self-center"
                aria-label="Swap units"
              >
                <ArrowLeftRight />
              </Button>

              <div className="flex flex-col gap-2">
                <Label htmlFor="uc-to">To</Label>
                <Select
                  value={toUnit.id}
                  onValueChange={(value) => setState((prev) => ({ ...prev, to: value }))}
                >
                  <SelectTrigger id="uc-to" className="min-h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {units.map((unit) => (
                      <SelectItem key={unit.id} value={unit.id}>
                        {unit.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-xl border bg-muted/30 p-6">
            <div className="flex flex-col gap-1">
              <span className="text-4xl font-semibold tracking-tight tabular-nums">
                {formatResult(converted)}
              </span>
              <span className="text-sm text-muted-foreground">{toUnit.label}</span>
            </div>

            <p className="text-sm text-muted-foreground">
              1 {fromUnit.id} = {formatResult(rate)} {toUnit.id}
            </p>

            <Separator />

            <div className="flex flex-col gap-3">
              <span className="text-xs font-medium text-muted-foreground">Common conversions</span>
              <div className="flex flex-wrap gap-2">
                {PRESETS[state.category].map((preset) => (
                  <Button
                    key={preset.label}
                    variant="outline"
                    onClick={() => applyPreset(preset)}
                    className="min-h-11 rounded-full px-4 text-xs"
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
