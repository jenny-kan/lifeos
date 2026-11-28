'use client';

import { useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { assessPassword, generatePassword, DEFAULT_PASSWORD_OPTIONS } from '@/lib/password-generator';
import { cn } from '@/lib/utils';

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Fires when a password is generated and inserted, so parents can sync a confirm field. */
  onGenerated?: (password: string) => void;
  autoComplete?: string;
  placeholder?: string;
}

const STRENGTH_BAR = [
  'bg-rose-500',
  'bg-rose-500',
  'bg-amber-500',
  'bg-emerald-500',
  'bg-emerald-500',
];

const STRENGTH_TEXT = [
  'text-rose-600 dark:text-rose-400',
  'text-rose-600 dark:text-rose-400',
  'text-amber-600 dark:text-amber-400',
  'text-emerald-600 dark:text-emerald-400',
  'text-emerald-600 dark:text-emerald-400',
];

/**
 * Password input with an explicitly user-triggered generator.
 *
 * Design rules (product-wide):
 * - Generation only ever happens on an explicit click of a clearly labeled button.
 * - If the user already typed a password, a confirmation step appears before
 *   anything is replaced. We never silently overwrite user input.
 * - After generation, a clear notice states that the value was generated.
 *
 * The helper panel lives inside the same focus scope as the input, so clicking
 * a button in it does not blur-and-unmount the panel mid-click.
 */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  onGenerated,
  autoComplete = 'new-password',
  placeholder = 'At least 10 characters',
}: PasswordFieldProps) {
  const hintId = `${id}-hint`;
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [confirmingReplace, setConfirmingReplace] = useState(false);
  const [copied, setCopied] = useState(false);

  const strength = useMemo(() => assessPassword(value), [value]);
  const showHelper = focused || generated || confirmingReplace;

  const insertGenerated = () => {
    const password = generatePassword(DEFAULT_PASSWORD_OPTIONS);
    onChange(password);
    setGenerated(true);
    setConfirmingReplace(false);
    setCopied(false);
    onGenerated?.(password);
  };

  const handleGenerateClick = () => {
    if (value.length > 0 && !generated) {
      // Never silently replace a password the user already entered.
      setConfirmingReplace(true);
      return;
    }
    insertGenerated();
  };

  const copyGenerated = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — the value is still visible in the field.
    }
  };

  return (
    <div
      className="space-y-2"
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        // Keep the helper mounted while focus moves within this field group
        // (e.g. onto the generate/copy buttons inside the panel).
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
    >
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="pr-11"
          onChange={(event) => {
            setGenerated(false);
            setConfirmingReplace(false);
            onChange(event.target.value);
          }}
          aria-describedby={showHelper ? hintId : undefined}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      {showHelper && (
        <div id={hintId} className="space-y-2.5 rounded-lg border bg-muted/40 p-3" aria-live="polite">
          {confirmingReplace ? (
            <div className="space-y-2">
              <p className="text-xs text-amber-700 dark:text-amber-400">
                This will replace the password you already typed. Nothing changes until you confirm.
              </p>
              <div className="flex gap-2">
                <Button type="button" size="sm" onClick={insertGenerated}>
                  Yes, replace it
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmingReplace(false)}
                >
                  Keep mine
                </Button>
              </div>
            </div>
          ) : (
            <>
              {value.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Want a strong password? Generate one — it will be inserted here, so save it in
                  your password manager.
                </p>
              ) : generated ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  Generated password inserted above. Save it somewhere safe — a password manager is
                  ideal.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Keep typing, or swap in a generated password.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                {value.length === 0 || generated ? (
                  <Button
                    type="button"
                    size="sm"
                    variant={generated ? 'outline' : 'secondary'}
                    onClick={handleGenerateClick}
                  >
                    <Wand2 aria-hidden="true" />
                    {generated ? 'Regenerate' : 'Generate password'}
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="outline" onClick={handleGenerateClick}>
                    <Wand2 aria-hidden="true" />
                    Replace with generated
                  </Button>
                )}
                {generated && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={copyGenerated}
                    aria-label="Copy generated password"
                  >
                    {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                )}
              </div>
            </>
          )}

          {value.length > 0 && !confirmingReplace && (
            <div className="space-y-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn('h-full rounded-full transition-all', STRENGTH_BAR[strength.score])}
                  style={{ width: `${Math.min(100, strength.bits)}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted-foreground">
                <span>
                  Strength:{' '}
                  <span className={cn('font-medium', STRENGTH_TEXT[strength.score])}>
                    {strength.label}
                  </span>{' '}
                  ({strength.bits} bits)
                </span>
                <span>Offline crack estimate: {strength.crackTime}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
