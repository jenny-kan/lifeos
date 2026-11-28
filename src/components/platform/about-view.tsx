'use client';

import { BadgeCheck, BookOpen, ClipboardCheck, Mail, RefreshCw, Scale } from 'lucide-react';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePlatformStore } from '@/store/platform-store';

const STANDARDS = [
  {
    icon: BadgeCheck,
    title: 'Verification before publication',
    text: 'Every guide is reviewed by an editor for accuracy, safety and usefulness before the Verified badge appears. Unverified guides never carry the badge.',
  },
  {
    icon: BookOpen,
    title: 'Primary sources, always linked',
    text: 'Repair steps, money tactics and health habits cite government agencies, standards bodies and established references at the bottom of each guide — so you can check our work.',
  },
  {
    icon: RefreshCw,
    title: 'Reviewed on a schedule',
    text: 'Guides carry a visible updated date and are re-reviewed regularly. When products, prices or official guidance change, we update and note it.',
  },
  {
    icon: ClipboardCheck,
    title: 'Corrections, not quiet edits',
    text: 'When we get something wrong, we fix it visibly. Substantial corrections are acknowledged rather than silently rewritten.',
  },
];

const TEAM = [
  { name: 'Alex Rivera', role: 'Editor-in-chief', note: 'Runs verification and the review calendar.' },
  { name: 'Priya Patel', role: 'Tools & data', note: 'Builds the calculators and checks the math.' },
  { name: 'Marcus Johnson', role: 'Community lead', note: 'Moderation, reputation and contributor care.' },
];

export function AboutView() {
  const navigate = usePlatformStore((s) => s.navigate);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">About</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        A practical knowledge platform, built on trust
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
        LifeOS exists because the internet is full of answers and short on solutions. We publish
        step-by-step guides that respect your time, tools that do the math for you, and a community
        that shares what actually worked — with editorial standards that make it all worth
        trusting.
      </p>

      <section className="mt-12" aria-label="What we cover">
        <h2 className="text-2xl font-semibold tracking-tight">What we cover</h2>
        <p className="mt-3 text-muted-foreground">
          Seven practical territories: fixing and maintaining your home, saving and managing money,
          getting more from technology, working with focus, sleeping and living well, cooking
          smarter, and traveling lighter. If it makes everyday life measurably better, it belongs
          here.
        </p>
      </section>

      <section className="mt-12" aria-label="Editorial standards">
        <h2 className="text-2xl font-semibold tracking-tight">Editorial standards</h2>
        <p className="mt-3 text-muted-foreground">
          Credibility is the product. These rules are not marketing — they are how the newsroom
          actually operates.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {STANDARDS.map((standard) => (
            <Card key={standard.title} className="h-full">
              <CardContent className="p-6">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <standard.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-semibold">{standard.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{standard.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-12" aria-label="Independence">
        <h2 className="text-2xl font-semibold tracking-tight">How we make money</h2>
        <div className="mt-6 rounded-xl border bg-muted/30 p-6">
          <div className="flex items-start gap-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-medium">Memberships, not manipulation</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                LifeOS is funded by optional Pro memberships. No advertising, no sponsored articles
                disguised as guides, no affiliate links that shape recommendations, and no selling
                of user data. When money and editorial independence could ever conflict,
                independence wins — and we would rather shut a feature down than compromise it.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-12" aria-label="Team">
        <h2 className="text-2xl font-semibold tracking-tight">The small team</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {TEAM.map((member) => (
            <Card key={member.name} className="h-full">
              <CardContent className="p-6">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                    {member.name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <h3 className="mt-3 font-semibold">{member.name}</h3>
                <p className="text-sm text-primary">{member.role}</p>
                <p className="mt-1.5 text-sm text-muted-foreground">{member.note}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-2xl border p-6" aria-label="Contact">
        <h2 className="text-xl font-semibold tracking-tight">Talk to us</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Found an error, want to contribute a guide, or have a privacy question? Write to{' '}
          <a
            href="mailto:hello@lifeos.example"
            className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            hello@lifeos.example
          </a>{' '}
          — a human reads every message. See also our{' '}
          <button
            type="button"
            className="text-primary underline-offset-2 hover:underline"
            onClick={() => navigate('privacy')}
          >
            privacy policy
          </button>
          .
        </p>
      </section>
    </div>
  );
}
