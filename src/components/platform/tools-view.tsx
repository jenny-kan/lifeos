'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bookmark, ChevronLeft, FolderOpen, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { getTool, TOOLS } from '@/components/tools/tool-registry';
import { api } from '@/lib/client-api';
import { formatDate } from '@/lib/format';
import type { ToolConfigSummary, User } from '@/lib/types';
import { cn } from '@/lib/utils';
import { usePlatformStore } from '@/store/platform-store';

const GROUPS = ['All', 'Finance', 'Security', 'Focus', 'Utilities'] as const;

export function ToolsView() {
  const toolSlug = usePlatformStore((s) => s.params.tool);
  const tool = getTool(toolSlug);
  if (tool) return <ToolRunner key={tool.slug} slug={tool.slug} />;
  return <ToolsHub />;
}

function ToolsHub() {
  const navigate = usePlatformStore((s) => s.navigate);
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('All');

  const tools = useMemo(
    () => (group === 'All' ? TOOLS : TOOLS.filter((t) => t.group === group)),
    [group]
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">Tools</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        Smart tools for practical decisions
      </h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Eight focused utilities that run entirely in your browser — nothing you type here is ever
        sent to a server. Sign in to save scenarios and revisit them anytime.
      </p>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter tools by category">
        {GROUPS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setGroup(name)}
            aria-pressed={group === name}
            className={cn(
              'h-9 rounded-full border px-4 text-sm font-medium transition-colors',
              group === name
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <button
            key={tool.slug}
            type="button"
            onClick={() => navigate('tool', { tool: tool.slug })}
            className="group flex h-full flex-col rounded-xl border bg-card p-6 text-left transition hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-lg bg-primary/10 text-primary">
                <tool.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
                {tool.group}
              </span>
            </div>
            <h2 className="mt-4 font-semibold text-lg group-hover:text-primary">{tool.name}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {tool.description}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

function ToolRunner({ slug }: { slug: string }) {
  const navigate = usePlatformStore((s) => s.navigate);
  const user = usePlatformStore((s) => s.user);
  const openAuth = usePlatformStore((s) => s.openAuth);
  const tool = getTool(slug);

  const [snapshot, setSnapshot] = useState<Record<string, unknown> | null>(null);
  const [injected, setInjected] = useState<unknown>(undefined);
  const [mountKey, setMountKey] = useState(0);

  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);

  const configKey = `tool:${slug}:user:${user?.id ?? 'anon'}`;
  const [configs, setConfigs] = useState<{ key: string; items: ToolConfigSummary[] } | null>(null);
  const configsLoading = user ? (!configs || configs.key !== configKey) : false;
  const savedScenarios = configs && configs.key === configKey ? configs.items : [];

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api<{ items: ToolConfigSummary[] }>('/api/tool-configs')
      .then((data) => {
        if (cancelled) return;
        setConfigs({
          key: configKey,
          items: data.items.filter((item) => item.toolSlug === slug),
        });
      })
      .catch(() => {
        // The section silently stays in its skeleton state until a retry.
      });
    return () => {
      cancelled = true;
    };
  }, [configKey, slug, user]);

  if (!tool) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <Button variant="ghost" onClick={() => navigate('tools')}>
          <ChevronLeft aria-hidden="true" /> All tools
        </Button>
        <p className="mt-8 text-muted-foreground">This tool does not exist.</p>
      </div>
    );
  }

  const ToolComponent = tool.component;

  const loadScenario = (config: string) => {
    try {
      setInjected(JSON.parse(config));
      setMountKey((k) => k + 1);
      toast.success('Scenario loaded');
    } catch {
      toast.error('This scenario could not be loaded.');
    }
  };

  const saveScenario = async () => {
    if (!saveName.trim()) {
      toast.error('Give your scenario a name first.');
      return;
    }
    setSaving(true);
    try {
      const data = await api<{ item: ToolConfigSummary }>('/api/tool-configs', {
        method: 'POST',
        json: {
          toolSlug: slug,
          name: saveName.trim(),
          config: JSON.stringify(snapshot ?? {}),
        },
      });
      setConfigs({ key: configKey, items: [data.item, ...savedScenarios] });
      setSaveOpen(false);
      setSaveName('');
      toast.success('Scenario saved', { description: 'Find it here or in your account page.' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the scenario.');
    } finally {
      setSaving(false);
    }
  };

  const deleteScenario = async (id: string) => {
    try {
      await api(`/api/tool-configs?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      setConfigs({ key: configKey, items: savedScenarios.filter((item) => item.id !== id) });
      toast('Scenario deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the scenario.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <Button variant="ghost" onClick={() => navigate('tools')} className="-ml-2">
        <ChevronLeft aria-hidden="true" /> All tools
      </Button>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <tool.icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tool.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{tool.description}</p>
          </div>
        </div>
        {user && (
          <Button variant="outline" onClick={() => setSaveOpen(true)}>
            <Bookmark aria-hidden="true" /> Save current setup
          </Button>
        )}
      </header>

      <div className="mt-8">
        <ToolComponent
          key={mountKey}
          initialState={injected}
          onStateChange={(state) => setSnapshot(state)}
        />
      </div>

      <section className="mt-10" aria-label="Saved scenarios">
        {!user ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed p-5">
            <div>
              <h2 className="font-medium">Save scenarios for later</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Sign in to keep your numbers — a loan setup, a savings goal, your subscription list.
              </p>
            </div>
            <Button variant="outline" onClick={() => openAuth('login', 'Sign in to save scenarios')}>
              Sign in to save
            </Button>
          </div>
        ) : configsLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : savedScenarios.length === 0 ? (
          <div className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
            No saved scenarios for this tool yet. Set it up and press{' '}
            <span className="font-medium text-foreground">Save current setup</span>.
          </div>
        ) : (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Saved scenarios
            </h2>
            {savedScenarios.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Updated {formatDate(item.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => loadScenario(item.config)}>
                    <FolderOpen aria-hidden="true" /> Load
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Delete scenario ${item.name}`}
                    onClick={() => deleteScenario(item.id)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Save this scenario</DialogTitle>
            <DialogDescription>
              Your current inputs will be stored in your account for this tool.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="scenario-name">Scenario name</Label>
            <Input
              id="scenario-name"
              placeholder="For example: House down payment"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              maxLength={60}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveScenario} disabled={saving}>
              {saving ? 'Saving...' : 'Save scenario'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
