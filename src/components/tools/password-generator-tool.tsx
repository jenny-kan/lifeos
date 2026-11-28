'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check as CheckIcon, Copy, RefreshCw, Wand2, X as XIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  DEFAULT_PASSWORD_OPTIONS,
  assessPassword,
  generatePassword,
  type PasswordOptions,
} from '@/lib/password-generator';

interface ToolProps {
  initialState?: unknown;
  onStateChange?: (state: Record<string, unknown>) => void;
}

type CharSetKey = 'lowercase' | 'uppercase' | 'digits' | 'symbols';

const CHAR_SETS: { key: CharSetKey; label: string }[] = [
  { key: 'lowercase', label: 'Lowercase (a-z)' },
  { key: 'uppercase', label: 'Uppercase (A-Z)' },
  { key: 'digits', label: 'Digits (0-9)' },
  { key: 'symbols', label: 'Symbols (!@#$...)' },
];

function readRecord(value: unknown): Record<string, unknown> | null {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function readBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function mergeOptions(initialState: unknown): PasswordOptions {
  const root = readRecord(initialState);
  const raw = root ? readRecord(root.options) : null;
  if (!raw) return { ...DEFAULT_PASSWORD_OPTIONS };
  const length = typeof raw.length === 'number' && Number.isFinite(raw.length) ? raw.length : DEFAULT_PASSWORD_OPTIONS.length;
  const merged: PasswordOptions = {
    length: Math.min(64, Math.max(8, Math.round(length))),
    lowercase: readBool(raw.lowercase, true),
    uppercase: readBool(raw.uppercase, true),
    digits: readBool(raw.digits, true),
    symbols: readBool(raw.symbols, true),
    avoidAmbiguous: readBool(raw.avoidAmbiguous, false),
  };
  if (!merged.lowercase && !merged.uppercase && !merged.digits && !merged.symbols) {
    return { ...DEFAULT_PASSWORD_OPTIONS };
  }
  return merged;
}

function scoreIndicatorClass(score: number): string {
  if (score < 2) return '[&_[data-slot=progress-indicator]]:bg-rose-500';
  if (score < 3) return '[&_[data-slot=progress-indicator]]:bg-amber-500';
  return '[&_[data-slot=progress-indicator]]:bg-emerald-500';
}

export default function PasswordGeneratorTool({ initialState, onStateChange }: ToolProps) {
  const [options, setOptions] = useState<PasswordOptions>(() => mergeOptions(initialState));
  const [password, setPassword] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [needsSetWarning, setNeedsSetWarning] = useState(false);
  const [checkValue, setCheckValue] = useState('');

  const strength = useMemo(() => assessPassword(password), [password]);
  const checkStrength = useMemo(
    () => (checkValue.length > 0 ? assessPassword(checkValue) : null),
    [checkValue],
  );

  const reportedState = useMemo<Record<string, unknown>>(() => ({ options }), [options]);

  useEffect(() => {
    if (!onStateChange) return;
    const id = window.setTimeout(() => onStateChange(reportedState), 400);
    return () => window.clearTimeout(id);
  }, [onStateChange, reportedState]);

  useEffect(() => {
    if (copiedKey === null) return;
    const id = window.setTimeout(() => setCopiedKey(null), 2000);
    return () => window.clearTimeout(id);
  }, [copiedKey]);

  useEffect(() => {
    if (!needsSetWarning) return;
    const id = window.setTimeout(() => setNeedsSetWarning(false), 3000);
    return () => window.clearTimeout(id);
  }, [needsSetWarning]);

  const generate = useCallback(() => {
    const next = generatePassword(options);
    setPassword(next);
    setHistory((prev) => [next, ...prev.filter((p) => p !== next)].slice(0, 5));
  }, [options]);

  const copyText = useCallback(async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
    } catch {
      // Clipboard unavailable (for example on insecure origins); ignore.
      setCopiedKey(null);
    }
  }, []);

  const toggleCharSet = (key: CharSetKey, checked: boolean) => {
    const next: PasswordOptions = { ...options, [key]: checked };
    if (!next.lowercase && !next.uppercase && !next.digits && !next.symbols) {
      setNeedsSetWarning(true);
      return;
    }
    setNeedsSetWarning(false);
    setOptions(next);
  };

  const checks = checkStrength
    ? [
        { label: 'At least 12 characters', ok: checkValue.length >= 12 },
        { label: 'Contains an uppercase letter', ok: /[A-Z]/.test(checkValue) },
        { label: 'Contains a lowercase letter', ok: /[a-z]/.test(checkValue) },
        { label: 'Contains a digit', ok: /[0-9]/.test(checkValue) },
        { label: 'Contains a symbol', ok: /[^a-zA-Z0-9]/.test(checkValue) },
      ]
    : [];

  return (
    <Card className="mx-auto w-full max-w-3xl">
      <CardHeader>
        <CardTitle>Password generator</CardTitle>
        <CardDescription>
          Create strong, random passwords and audit existing ones. Everything runs locally in your browser.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="generate">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="generate">Generate</TabsTrigger>
            <TabsTrigger value="check">Check strength</TabsTrigger>
          </TabsList>

          <TabsContent value="generate" className="mt-4 flex flex-col gap-6">
            <div className="min-h-16 rounded-lg border bg-muted/50 p-4" aria-live="polite">
              {password ? (
                <p className="font-mono text-xl break-all">{password}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Click Generate to create a strong password</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={generate}
                className="min-h-11 bg-emerald-600 text-white hover:bg-emerald-600/90 dark:bg-emerald-500 dark:text-white dark:hover:bg-emerald-500/90"
              >
                <Wand2 />
                Generate
              </Button>
              <Button
                variant="outline"
                onClick={() => copyText(password, 'main')}
                disabled={!password}
                className="min-h-11"
              >
                {copiedKey === 'main' ? <CheckIcon /> : <Copy />}
                {copiedKey === 'main' ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" onClick={generate} disabled={!password} className="min-h-11">
                <RefreshCw />
                Regenerate
              </Button>
              <span aria-live="polite" className="sr-only">
                {copiedKey === 'main' ? 'Password copied to clipboard' : ''}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Strength</span>
                <span className="text-sm text-muted-foreground">{password ? strength.label : '—'}</span>
              </div>
              <Progress
                value={password ? (strength.score / 4) * 100 : 0}
                className={cn('h-2.5 bg-muted', scoreIndicatorClass(strength.score))}
              />
              <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-muted-foreground">
                <span>Entropy: {password ? `${strength.bits} bits` : '—'}</span>
                <span>Offline crack estimate: {password ? strength.crackTime : '—'}</span>
              </div>
            </div>

            <Separator />

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="pg-length">Length</Label>
                  <Badge variant="secondary" className="tabular-nums">
                    {options.length}
                  </Badge>
                </div>
                <Slider
                  id="pg-length"
                  min={8}
                  max={64}
                  step={1}
                  value={[options.length]}
                  onValueChange={(value) => {
                    const next = value[0];
                    if (typeof next === 'number') setOptions((prev) => ({ ...prev, length: next }));
                  }}
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {CHAR_SETS.map((set) => (
                  <div key={set.key} className="flex min-h-11 items-center gap-3">
                    <Checkbox
                      id={`pg-${set.key}`}
                      checked={options[set.key]}
                      onCheckedChange={(checked) => toggleCharSet(set.key, checked === true)}
                    />
                    <Label htmlFor={`pg-${set.key}`} className="min-h-11 items-center leading-none">
                      {set.label}
                    </Label>
                  </div>
                ))}
                <div className="flex min-h-11 items-center gap-3 sm:col-span-2">
                  <Checkbox
                    id="pg-avoid-ambiguous"
                    checked={options.avoidAmbiguous}
                    onCheckedChange={(checked) =>
                      setOptions((prev) => ({ ...prev, avoidAmbiguous: checked === true }))
                    }
                  />
                  <Label htmlFor="pg-avoid-ambiguous" className="min-h-11 items-center leading-none">
                    Avoid look-alike characters (l, 1, I, O, 0)
                  </Label>
                </div>
              </div>

              {needsSetWarning && (
                <p className="text-xs text-amber-600 dark:text-amber-400" role="status">
                  At least one character set is required.
                </p>
              )}
            </div>

            <Separator />

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Recent passwords</span>
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Generated passwords appear here for quick copying.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {history.map((item, index) => (
                    <div
                      key={`${item}-${index}`}
                      className="flex min-h-11 items-center gap-2 rounded-lg border px-3 py-1.5"
                    >
                      <code className="min-w-0 flex-1 truncate font-mono text-sm">{item}</code>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0"
                        aria-label={`Copy password ${index + 1}`}
                        onClick={() => copyText(item, `history-${index}`)}
                      >
                        {copiedKey === `history-${index}` ? (
                          <CheckIcon className="text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Copy />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                History stays in this browser tab and is never sent anywhere.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="check" className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="pg-check">Password to check</Label>
              <Input
                id="pg-check"
                type="text"
                className="min-h-11 font-mono"
                placeholder="Type a password to check"
                value={checkValue}
                onChange={(event) => setCheckValue(event.target.value)}
                autoComplete="off"
              />
            </div>

            {checkStrength ? (
              <>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Strength</span>
                    <span className="text-sm text-muted-foreground">{checkStrength.label}</span>
                  </div>
                  <Progress
                    value={(checkStrength.score / 4) * 100}
                    className={cn('h-2.5 bg-muted', scoreIndicatorClass(checkStrength.score))}
                  />
                  <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-muted-foreground">
                    <span>Entropy: {checkStrength.bits} bits</span>
                    <span>Offline crack estimate: {checkStrength.crackTime}</span>
                  </div>
                </div>

                <ul className="flex flex-col gap-2">
                  {checks.map((check) => (
                    <li key={check.label} className="flex items-center gap-2 text-sm">
                      {check.ok ? (
                        <CheckIcon className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XIcon className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                      )}
                      <span className={check.ok ? 'text-foreground' : 'text-muted-foreground'}>
                        {check.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Enter a password to see a live assessment.</p>
            )}

            <p className="text-xs text-muted-foreground">Checking happens locally in your browser.</p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
