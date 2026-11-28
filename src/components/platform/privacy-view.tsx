'use client';

import { Cookie, Database, Download, Eye, Lock, ShieldCheck, Timer, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePlatformStore } from '@/store/platform-store';

const PRINCIPLES = [
  {
    icon: Database,
    title: 'Data minimization',
    text: 'We store your account, your contributions and your saved tool scenarios. That is the complete list. No tracking profiles, no behavioral dossiers.',
  },
  {
    icon: Eye,
    title: 'No third-party trackers',
    text: 'Zero advertising or analytics scripts from other companies run on this site. Optional, first-party-only analytics live behind an explicit consent choice.',
  },
  {
    icon: Lock,
    title: 'Sessions, not surveillance',
    text: 'Passwords are stored as salted scrypt hashes. Sessions live in secure, httpOnly cookies and expire after 30 days. Login attempts are rate-limited.',
  },
  {
    icon: ShieldCheck,
    title: 'Consent that means something',
    text: 'Cookie choices are informed, specific and revocable at any time from the footer. Essential cookies keep you signed in; everything else is opt-in.',
  },
];

export function PrivacyView() {
  const navigate = usePlatformStore((s) => s.navigate);
  const setCookieBannerOpen = usePlatformStore((s) => s.setCookieBannerOpen);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">Privacy</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Privacy policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: January 2026</p>

      <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
        This policy explains what LifeOS collects, why, and the controls you have. It is written to
        be read — not to be endured.
      </p>

      <section className="mt-10" aria-label="Principles">
        <h2 className="text-2xl font-semibold tracking-tight">Our principles</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {PRINCIPLES.map((principle) => (
            <Card key={principle.title} className="h-full">
              <CardContent className="p-6">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <principle.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-semibold">{principle.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{principle.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-label="What we store">
        <h2 className="text-2xl font-semibold tracking-tight">What we store, exactly</h2>
        <ul className="mt-4 space-y-3 text-muted-foreground">
          <li className="rounded-xl border p-4">
            <span className="font-medium text-foreground">Account:</span> name, email, a salted
            password hash, plan, reputation score, creation date.
          </li>
          <li className="rounded-xl border p-4">
            <span className="font-medium text-foreground">Contributions:</span> guides and tips you
            author, your upvotes and helpful votes.
          </li>
          <li className="rounded-xl border p-4">
            <span className="font-medium text-foreground">Saved scenarios:</span> the inputs you
            explicitly save from tools (they stay in your browser until you press save).
          </li>
          <li className="rounded-xl border p-4">
            <span className="font-medium text-foreground">Consent log:</span> your cookie choices
            with a random session key — not your identity.
          </li>
          <li className="rounded-xl border p-4">
            <span className="font-medium text-foreground">Newsletter:</span> your email, if you
            subscribe. One click to leave, and you are gone.
          </li>
        </ul>
      </section>

      <section className="mt-10" aria-label="Your rights">
        <h2 className="text-2xl font-semibold tracking-tight">Your rights</h2>
        <p className="mt-3 text-muted-foreground">
          Wherever you live, we honor the strong versions of these rights: access, export,
          correction, and erasure.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Card>
            <CardContent className="p-5">
              <Download className="h-5 w-5 text-primary" aria-hidden="true" />
              <h3 className="mt-2 text-sm font-semibold">Export</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Download everything we hold about you as JSON from your account page.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <Timer className="h-5 w-5 text-primary" aria-hidden="true" />
              <h3 className="mt-2 text-sm font-semibold">Correction</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Edit your name and password anytime; email us for anything else.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <Trash2 className="h-5 w-5 text-primary" aria-hidden="true" />
              <h3 className="mt-2 text-sm font-semibold">Erasure</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Delete your account and data in one click — immediate and complete.
              </p>
            </CardContent>
          </Card>
        </div>
        <Button variant="outline" className="mt-4" onClick={() => navigate('account')}>
          Go to account controls
        </Button>
      </section>

      <section className="mt-10" aria-label="Cookies">
        <h2 className="text-2xl font-semibold tracking-tight">Cookies</h2>
        <div className="mt-4 space-y-3 text-muted-foreground">
          <p>
            <span className="font-medium text-foreground">Essential</span> — one session cookie that
            keeps you signed in. No consent needed; the site cannot work without it.
          </p>
          <p>
            <span className="font-medium text-foreground">Optional</span> — functional preferences
            and first-party analytics, both off until you say yes, both revocable anytime.
          </p>
        </div>
        <Button variant="outline" className="mt-4" onClick={() => setCookieBannerOpen(true)}>
          <Cookie aria-hidden="true" /> Review my cookie choices
        </Button>
      </section>

      <section className="mt-10" aria-label="Retention and contact">
        <h2 className="text-2xl font-semibold tracking-tight">Retention and contact</h2>
        <p className="mt-3 text-muted-foreground">
          Sessions expire after 30 days of inactivity. Deleted accounts are removed immediately —
          published contributions survive with the author credit “deleted user”, because the
          community’s knowledge belongs to everyone. For any privacy question, write to{' '}
          <a
            href="mailto:privacy@lifeos.example"
            className="text-primary underline-offset-2 hover:underline"
          >
            privacy@lifeos.example
          </a>
          .
        </p>
      </section>
    </div>
  );
}
