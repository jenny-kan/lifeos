'use client';

import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { api } from '@/lib/client-api';
import { usePlatformStore } from '@/store/platform-store';

const STORAGE_KEY = 'lifeos_consent';
const SESSION_KEY = 'lifeos_sid';

interface Consent {
  essential: true;
  functional: boolean;
  analytics: boolean;
  grantedAt: string;
}

function readConsent(): Consent | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Consent>;
    if (typeof parsed.functional !== 'boolean' || typeof parsed.analytics !== 'boolean') return null;
    return {
      essential: true,
      functional: parsed.functional,
      analytics: parsed.analytics,
      grantedAt: parsed.grantedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function sessionKey(): string {
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) return existing;
    const generated =
      globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 24) ??
      Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
    window.localStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return 'anonymous-session';
  }
}

export function CookieConsent() {
  const open = usePlatformStore((s) => s.cookieBannerOpen);
  const setCookieBannerOpen = usePlatformStore((s) => s.setCookieBannerOpen);

  // First visit: show the banner shortly after load if no decision exists yet.
  useEffect(() => {
    if (readConsent()) return;
    const timer = window.setTimeout(() => {
      usePlatformStore.getState().setCookieBannerOpen(true);
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);

  if (!open) return null;
  return <ConsentBanner onClose={() => setCookieBannerOpen(false)} />;
}

/**
 * Mounted fresh each time the banner opens, so toggles initialize
 * from the stored decision without effects syncing state.
 */
function ConsentBanner({ onClose }: { onClose: () => void }) {
  const [managing, setManaging] = useState(false);
  const [functional, setFunctional] = useState(() => readConsent()?.functional ?? false);
  const [analytics, setAnalytics] = useState(() => readConsent()?.analytics ?? false);

  const decide = (nextFunctional: boolean, nextAnalytics: boolean) => {
    const consent: Consent = {
      essential: true,
      functional: nextFunctional,
      analytics: nextAnalytics,
      grantedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch {
      // Storage may be unavailable — the choice still applies for this visit.
    }
    api('/api/consent', {
      method: 'POST',
      json: {
        functional: nextFunctional,
        analytics: nextAnalytics,
        sessionKey: sessionKey(),
      },
    }).catch(() => {
      // Logging is best-effort; the choice is honored locally regardless.
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      className="fixed inset-x-4 bottom-4 z-50 rounded-2xl border bg-card p-5 shadow-xl sm:inset-x-auto sm:left-4 sm:max-w-md"
    >
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Cookie className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm font-semibold">A quick word on cookies</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Essential cookies keep you signed in. Optional functional and analytics cookies stay
            off until you opt in. No third-party trackers, ever.
          </p>
        </div>
      </div>

      {managing && (
        <div className="mt-4 space-y-3 rounded-lg border bg-muted/40 p-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="consent-functional" className="text-xs font-medium">
                Functional
              </Label>
              <p className="text-xs text-muted-foreground">
                Remembers tool preferences and interface choices.
              </p>
            </div>
            <Switch
              id="consent-functional"
              checked={functional}
              onCheckedChange={setFunctional}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="consent-analytics" className="text-xs font-medium">
                Analytics (first-party only)
              </Label>
              <p className="text-xs text-muted-foreground">
                Anonymous usage counts that help us improve. Never shared.
              </p>
            </div>
            <Switch id="consent-analytics" checked={analytics} onCheckedChange={setAnalytics} />
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {managing ? (
          <Button size="sm" onClick={() => decide(functional, analytics)}>
            Save my choices
          </Button>
        ) : (
          <>
            <Button size="sm" onClick={() => decide(true, true)}>
              Accept all
            </Button>
            <Button size="sm" variant="outline" onClick={() => decide(false, false)}>
              Essential only
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setManaging(true)}>
              Manage
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
