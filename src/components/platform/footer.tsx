'use client';

import { useState, type FormEvent } from 'react';
import { Send, Sprout } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/client-api';
import { usePlatformStore, type View } from '@/store/platform-store';

export function Footer() {
  const navigate = usePlatformStore((s) => s.navigate);
  const setCookieBannerOpen = usePlatformStore((s) => s.setCookieBannerOpen);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const subscribe = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await api<{ ok: boolean; already: boolean }>('/api/newsletter', {
        method: 'POST',
        json: { email: email.trim().toLowerCase() },
      });
      if (data.already) {
        toast('You are already on the list', { description: 'Look for The Practical Brief weekly.' });
      } else {
        toast.success('Subscribed', { description: 'The Practical Brief lands every Friday.' });
      }
      setEmail('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not subscribe. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const exploreLinks: { label: string; view: View }[] = [
    { label: 'Guides library', view: 'guides' },
    { label: 'Productivity tools', view: 'tools' },
    { label: 'Community tips', view: 'community' },
    { label: 'Pricing', view: 'pricing' },
  ];

  const companyLinks: { label: string; onClick: () => void }[] = [
    { label: 'About and standards', onClick: () => navigate('about') },
    { label: 'Privacy policy', onClick: () => navigate('privacy') },
    { label: 'Cookie settings', onClick: () => setCookieBannerOpen(true) },
  ];

  return (
    <footer className="mt-auto border-t bg-muted/40">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-500 text-white">
                <Sprout className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-lg font-semibold tracking-tight">LifeOS</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              A practical knowledge platform: editor-verified guides, smart tools and a helpful
              community, so you can fix more, save more and live better.
            </p>
          </div>

          <nav aria-label="Explore">
            <h3 className="text-sm font-semibold">Explore</h3>
            <ul className="mt-4 space-y-2.5">
              {exploreLinks.map((link) => (
                <li key={link.label}>
                  <button
                    type="button"
                    onClick={() => navigate(link.view)}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company">
            <h3 className="text-sm font-semibold">Company</h3>
            <ul className="mt-4 space-y-2.5">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <button
                    type="button"
                    onClick={link.onClick}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
              <li>
                <a
                  href="mailto:hello@lifeos.example"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Contact
                </a>
              </li>
            </ul>
          </nav>

          <div>
            <h3 className="text-sm font-semibold">The Practical Brief</h3>
            <p className="mt-4 text-sm text-muted-foreground">
              One genuinely useful idea in your inbox each week. No spam, unsubscribe anytime.
            </p>
            <form onSubmit={subscribe} className="mt-4 flex gap-2" noValidate>
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <Input
                id="newsletter-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-background"
              />
              <Button type="submit" disabled={submitting} aria-label="Subscribe">
                <Send aria-hidden="true" />
                <span className="hidden sm:inline">Subscribe</span>
              </Button>
            </form>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-3 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>&copy; {new Date().getFullYear()} LifeOS. Built for practical people.</p>
          <p>No third-party trackers. Your data stays yours.</p>
        </div>
      </div>
    </footer>
  );
}
