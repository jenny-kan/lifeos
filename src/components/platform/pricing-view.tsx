'use client';

import { useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { toast } from 'sonner';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { api } from '@/lib/client-api';
import type { User } from '@/lib/types';
import { cn } from '@/lib/utils';
import { usePlatformStore } from '@/store/platform-store';

const FAQ = [
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. Pro is month-to-month (or yearly if you choose it) and you keep access until the end of the current period. No dark patterns, no retention scripts.',
  },
  {
    q: 'What exactly is a Pro guide?',
    a: 'Pro guides are our deep, workbook-style playbooks — bill negotiation scripts, full systems for email and focus, and detailed financial builds. Everything else stays free forever.',
  },
  {
    q: 'Do you sell my data or run ads?',
    a: 'No. We run zero third-party trackers, and your account data is never sold or shared. LifeOS is funded by memberships, not surveillance.',
  },
  {
    q: 'Can I contribute without paying?',
    a: 'Absolutely. Community tips, upvotes and feedback are free and always will be. Good contributors earn reputation, not bills.',
  },
  {
    q: 'How do refunds work?',
    a: 'If Pro is not useful to you in the first 30 days, write to us and we refund it — no forms, no interrogation.',
  },
];

export function PricingView() {
  const user = usePlatformStore((s) => s.user);
  const setUser = usePlatformStore((s) => s.setUser);
  const openAuth = usePlatformStore((s) => s.openAuth);
  const [yearly, setYearly] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const changePlan = async (plan: 'pro' | 'lifetime') => {
    if (!user) {
      openAuth('register', 'Create a free account first — upgrading takes one click.');
      return;
    }
    setBusy(plan);
    try {
      const data = await api<{ user: User }>('/api/account/plan', {
        method: 'POST',
        json: { plan },
      });
      setUser(data.user);
      toast.success(
        plan === 'lifetime' ? 'Lifetime access activated' : 'Welcome to LifeOS Pro',
        { description: 'Your plan is active — manage it anytime from your account.' }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not change your plan.');
    } finally {
      setBusy(null);
    }
  };

  const plans = [
    {
      id: 'free' as const,
      name: 'Free',
      price: '$0',
      period: 'forever',
      description: 'Everything you need to start fixing and saving.',
      features: [
        'All free guides, forever',
        'All 8 productivity tools',
        'Community tips and upvoting',
        'Save tool scenarios',
        'Weekly Practical Brief email',
      ],
      missing: ['Pro playbook guides'],
      cta:
        !user
          ? 'Start free'
          : user.plan === 'free'
            ? 'Your current plan'
            : 'Included in your membership',
      action: () => openAuth('register'),
      highlighted: false,
    },
    {
      id: 'pro' as const,
      name: 'Pro',
      price: yearly ? '$58' : '$6',
      period: yearly ? 'per year' : 'per month',
      description: 'Deep playbooks and the full library.',
      features: [
        'Everything in Free',
        'Every Pro playbook guide',
        'Supports editorial independence',
        'Priority review of your tips',
        'Early access to new tools',
      ],
      missing: [],
      cta: user?.plan === 'pro' ? 'Your current plan' : user?.plan === 'lifetime' ? 'Included in Lifetime' : 'Upgrade to Pro',
      action: () => changePlan('pro'),
      highlighted: true,
    },
    {
      id: 'lifetime' as const,
      name: 'Lifetime',
      price: '$149',
      period: 'one time',
      description: 'Pay once, keep everything forever.',
      features: [
        'Everything in Pro, forever',
        'One-time payment — never billed again',
        'Founding member badge',
        'Our gratitude, permanently',
      ],
      missing: [],
      cta: user?.plan === 'lifetime' ? 'Your current plan' : 'Get Lifetime',
      action: () => changePlan('lifetime'),
      highlighted: false,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Pricing</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Simple pricing, honest value
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
          Free gets you a genuinely useful platform. Pro keeps it independent — no ads, no sponsored
          posts, no data brokerage.
        </p>

        <div className="mt-6 inline-flex items-center rounded-full border bg-card p-1" role="group" aria-label="Billing period">
          <button
            type="button"
            onClick={() => setYearly(false)}
            aria-pressed={!yearly}
            className={cn(
              'h-9 rounded-full px-4 text-sm font-medium transition-colors',
              !yearly ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setYearly(true)}
            aria-pressed={yearly}
            className={cn(
              'h-9 rounded-full px-4 text-sm font-medium transition-colors',
              yearly ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
            )}
          >
            Yearly <span className="text-xs opacity-80">— save 20%</span>
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent =
            (plan.id === 'free' && (user?.plan ?? 'free') === 'free') ||
            (plan.id !== 'free' && user?.plan === plan.id);
          const disabled = isCurrent || (plan.id === 'free' && !user);
          return (
            <Card
              key={plan.id}
              className={cn(
                'relative flex h-full flex-col',
                plan.highlighted && 'border-primary shadow-lg shadow-primary/10 ring-1 ring-primary'
              )}
            >
              {plan.highlighted && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 border-transparent bg-primary text-primary-foreground">
                  Most popular
                </Badge>
              )}
              <CardHeader>
                <h2 className="text-lg font-semibold">{plan.name}</h2>
                <p className="text-sm text-muted-foreground">{plan.description}</p>
                <p className="mt-4">
                  <span className="text-4xl font-semibold tracking-tight">{plan.price}</span>{' '}
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </p>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col">
                <ul className="space-y-2.5 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                  {plan.missing.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-muted-foreground">
                      <Minus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-6 w-full"
                  variant={plan.highlighted ? 'default' : 'outline'}
                  disabled={disabled || busy === plan.id}
                  onClick={plan.action}
                >
                  {busy === plan.id ? 'Processing...' : plan.cta}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Plan changes take effect immediately, and you can switch or cancel anytime from your
        account settings.
      </p>

      <section className="mx-auto mt-16 max-w-2xl" aria-label="Frequently asked questions">
        <h2 className="text-center text-2xl font-semibold tracking-tight">Questions, answered</h2>
        <Accordion type="single" collapsible className="mt-6">
          {FAQ.map((item) => (
            <AccordionItem key={item.q} value={item.q}>
              <AccordionTrigger className="text-left">{item.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  );
}
