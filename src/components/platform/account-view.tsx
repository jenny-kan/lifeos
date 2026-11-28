'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  Bookmark,
  Cookie,
  Download,
  FolderOpen,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { getTool } from '@/components/tools/tool-registry';
import { api } from '@/lib/client-api';
import { formatDate, reputationLevel } from '@/lib/format';
import type { ToolConfigSummary, User } from '@/lib/types';
import { usePlatformStore } from '@/store/platform-store';
import { PasswordField } from './password-field';

export function AccountView() {
  const user = usePlatformStore((s) => s.user);
  const userLoaded = usePlatformStore((s) => s.userLoaded);
  const setUser = usePlatformStore((s) => s.setUser);
  const openAuth = usePlatformStore((s) => s.openAuth);
  const navigate = usePlatformStore((s) => s.navigate);
  const setCookieBannerOpen = usePlatformStore((s) => s.setCookieBannerOpen);

  if (!userLoaded) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6">
        <Card className="mx-auto max-w-md text-center">
          <CardContent className="p-8">
            <h1 className="text-xl font-semibold">Your account</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sign in to manage your profile, security, saved scenarios and data rights.
            </p>
            <Button className="mt-5" onClick={() => openAuth('login', 'Sign in to manage your account')}>
              Sign in
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar className="h-16 w-16">
          <AvatarFallback className="bg-primary/10 text-lg font-semibold text-primary">
            {user.name
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{user.name}</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge
              className={
                user.plan === 'free'
                  ? 'font-normal'
                  : 'border-transparent bg-amber-500/10 text-amber-700 dark:text-amber-400'
              }
            >
              {user.plan === 'free' ? 'Free plan' : user.plan === 'pro' ? 'Pro member' : 'Lifetime member'}
            </Badge>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${reputationLevel(user.reputation).className}`}>
              {reputationLevel(user.reputation).label} · {user.reputation} reputation
            </span>
            <span className="text-xs text-muted-foreground">
              Member since {formatDate(user.createdAt)}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6">
        <MembershipCard user={user} onUpgrade={() => navigate('pricing')} />
        <PasswordCard />
        <ScenariosCard onOpenTool={(slug) => navigate('tool', { tool: slug })} />
        <PrivacyCard
          onCookieSettings={() => setCookieBannerOpen(true)}
          onOpenPolicy={() => navigate('privacy')}
        />
        <DangerZoneCard
          onDelete={async () => {
            try {
              await api('/api/account', { method: 'DELETE' });
              setUser(null);
              toast('Account deleted', {
                description: 'Your data has been removed. Guides and tips keep their author credit.',
              });
              navigate('home');
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Could not delete the account.');
            }
          }}
        />
      </div>
    </div>
  );
}

function MembershipCard({ user, onUpgrade }: { user: User; onUpgrade: () => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Membership</CardTitle>
        <CardDescription>
          {user.plan === 'free'
            ? 'You are on the free plan — all guides marked Free, all tools, full community access.'
            : user.plan === 'pro'
              ? 'Pro membership: every playbook guide and priority tip review. Thank you for supporting independent editorial.'
              : 'Lifetime membership: everything, forever. Thank you for being a founding member.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {user.plan === 'free' ? (
          <Button onClick={onUpgrade}>Upgrade to Pro</Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={onUpgrade}>
              Change plan
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (!current) {
      setError('Enter your current password first.');
      return;
    }
    if (next.length < 10 || !/[a-z]/.test(next) || !/[A-Z]/.test(next) || !/[0-9]/.test(next)) {
      setError('New password: at least 10 characters with upper, lower and a digit.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api('/api/account/password', {
        method: 'PATCH',
        json: { current, next },
      });
      setCurrent('');
      setNext('');
      toast.success('Password updated', {
        description: 'Use your new password next time you sign in.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Security</CardTitle>
        <CardDescription>
          Change your password. The generator only fills the field when you ask it to.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="max-w-md space-y-4" noValidate>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="space-y-2">
            <Label htmlFor="current-password">Current password</Label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </div>
          <PasswordField id="next-password" label="New password" value={next} onChange={setNext} />
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Updating...' : 'Update password'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function ScenariosCard({ onOpenTool }: { onOpenTool: (slug: string) => void }) {
  const user = usePlatformStore((s) => s.user);
  const [configs, setConfigs] = useState<ToolConfigSummary[] | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api<{ items: ToolConfigSummary[] }>('/api/tool-configs')
      .then((data) => {
        if (!cancelled) setConfigs(data.items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  const remove = async (id: string) => {
    try {
      await api(`/api/tool-configs?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      setConfigs((prev) => (prev ?? []).filter((item) => item.id !== id));
      toast('Scenario deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the scenario.');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Bookmark className="h-4 w-4 text-primary" aria-hidden="true" />
          Saved tool scenarios
        </CardTitle>
        <CardDescription>
          Numbers you saved from the tools — loan setups, savings goals and more.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!configs ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : configs.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing saved yet. Open any tool, set it up and press “Save current setup”.
          </p>
        ) : (
          <div className="space-y-2">
            {configs.map((config) => {
              const tool = getTool(config.toolSlug);
              return (
                <div
                  key={config.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{config.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {tool ? tool.name : config.toolSlug} · updated {formatDate(config.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenTool(config.toolSlug)}
                    >
                      <FolderOpen aria-hidden="true" /> Open tool
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Delete scenario ${config.name}`}
                      onClick={() => remove(config.id)}
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PrivacyCard({
  onCookieSettings,
  onOpenPolicy,
}: {
  onCookieSettings: () => void;
  onOpenPolicy: () => void;
}) {
  const [exporting, setExporting] = useState(false);

  const exportData = async () => {
    setExporting(true);
    try {
      const response = await fetch('/api/account/export');
      if (!response.ok) throw new Error('Export failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'lifeos-data-export.json';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success('Your data export is downloading');
    } catch {
      toast.error('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Your data, your rights</CardTitle>
        <CardDescription>
          GDPR-style controls, actually wired up: see everything we hold, export it, or delete it.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportData} disabled={exporting}>
          <Download aria-hidden="true" />
          {exporting ? 'Preparing...' : 'Download my data'}
        </Button>
        <Button variant="outline" onClick={onCookieSettings}>
          <Cookie aria-hidden="true" /> Cookie settings
        </Button>
        <Button variant="ghost" onClick={onOpenPolicy}>
          Read the privacy policy
        </Button>
      </CardContent>
    </Card>
  );
}

function DangerZoneCard({ onDelete }: { onDelete: () => Promise<void> }) {
  const [deleting, setDeleting] = useState(false);

  return (
    <Card className="border-rose-500/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base text-rose-600 dark:text-rose-400">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          Danger zone
        </CardTitle>
        <CardDescription>
          Deleting your account removes your profile, sessions, votes and saved scenarios
          immediately. Your published tips and guides keep their author credit as “deleted user”.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" disabled={deleting}>
              <Trash2 aria-hidden="true" />
              {deleting ? 'Deleting...' : 'Delete my account'}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This is permanent and immediate. There is no undo. Consider downloading your data
                first.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Separator />
            <AlertDialogFooter>
              <AlertDialogCancel>Keep my account</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-white hover:bg-destructive/90"
                disabled={deleting}
                onClick={(event) => {
                  event.preventDefault();
                  setDeleting(true);
                  onDelete().finally(() => setDeleting(false));
                }}
              >
                {deleting ? 'Deleting...' : 'Yes, delete everything'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
