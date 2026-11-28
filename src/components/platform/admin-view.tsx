'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BadgeCheck,
  BookOpen,
  Check,
  Eye,
  FileText,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/client-api';
import { formatCompact, formatDate, formatCurrency } from '@/lib/format';
import type { AdminGuideRow, AdminStats, AdminUserRow, Role, TipSummary } from '@/lib/types';
import { usePlatformStore } from '@/store/platform-store';

export function AdminView() {
  const user = usePlatformStore((s) => s.user);
  const userLoaded = usePlatformStore((s) => s.userLoaded);
  const openAuth = usePlatformStore((s) => s.openAuth);
  const allowed = user?.role === 'admin' || user?.role === 'editor';

  if (!userLoaded) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <Card className="mx-auto max-w-md text-center">
          <CardContent className="p-8">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-xl font-semibold">Admin area</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {user
                ? 'Your account does not have editor or admin permissions.'
                : 'Sign in with an editor or admin account to manage content and moderation.'}
            </p>
            {!user && (
              <Button className="mt-5" onClick={() => openAuth('login', 'Sign in with an editor account')}>
                Sign in
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">Admin</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-2 text-muted-foreground">
        Signed in as {user.name} ({user.role}). Content, moderation and members at a glance.
      </p>

      <Tabs defaultValue="overview" className="mt-8">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="moderation">Moderation</TabsTrigger>
          <TabsTrigger value="guides">Guides</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-6">
          <OverviewTab />
        </TabsContent>
        <TabsContent value="moderation" className="mt-6">
          <ModerationTab />
        </TabsContent>
        <TabsContent value="guides" className="mt-6">
          <GuidesTab />
        </TabsContent>
        <TabsContent value="members" className="mt-6">
          <MembersTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ChartTipBox({ active, payload, label }: { active?: boolean; payload?: { value?: number | string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-sm">
      <p className="font-medium">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-muted-foreground">
          {typeof entry.value === 'number' ? `${entry.value} guides` : entry.value}
        </p>
      ))}
    </div>
  );
}

function OverviewTab() {
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<AdminStats>('/api/admin/stats')
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!stats) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  const cards = [
    { label: 'Members', value: formatCompact(stats.users), icon: Users },
    { label: 'Guides', value: String(stats.guides), icon: BookOpen },
    { label: 'Community tips', value: String(stats.tips), icon: FileText },
    { label: 'Pending review', value: String(stats.pendingTips), icon: ShieldAlert },
    { label: 'Total guide views', value: formatCompact(stats.totalViews), icon: Eye },
    { label: 'Paying members', value: String(stats.proMembers), icon: BadgeCheck },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">{card.value}</p>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                <card.icon className="h-5 w-5" aria-hidden="true" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Published guides per topic</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.categories} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11 }}
                    stroke="var(--muted-foreground)"
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                    height={56}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <Tooltip content={<ChartTipBox />} cursor={{ fill: 'var(--muted)' }} />
                  <Bar dataKey="guides" fill="var(--chart-2)" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top guides by views</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {stats.topGuides.map((guide, index) => (
                <li key={guide.slug} className="flex items-center gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{guide.title}</span>
                  <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatCompact(guide.views)}
                    </span>
                    <span className="flex items-center gap-1">
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      {guide.helpfulCount}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Newest members</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 sm:grid-cols-2">
            {stats.recentUsers.map((member) => (
              <li key={member.id} className="flex items-center gap-3 rounded-lg border p-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {member.name
                      .split(' ')
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{member.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                </div>
                <Badge variant="outline" className="shrink-0 font-normal">
                  {member.role}
                </Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function ModerationTab() {
  const [tips, setTips] = useState<TipSummary[] | null>(null);
  const [deciding, setDeciding] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ items: TipSummary[] }>('/api/admin/tips')
      .then((data) => {
        if (!cancelled) setTips(data.items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const moderate = async (tip: TipSummary, status: 'approved' | 'rejected') => {
    setDeciding(tip.id);
    try {
      const data = await api<{ tip: TipSummary }>(`/api/admin/tips/${tip.id}`, {
        method: 'PATCH',
        json: { status },
      });
      setTips((prev) =>
        (prev ?? []).map((item) => (item.id === tip.id ? { ...item, status: data.tip.status } : item))
      );
      toast.success(
        status === 'approved' ? 'Tip approved and published' : 'Tip rejected',
        status === 'approved'
          ? { description: `${tip.authorName} earned +10 reputation.` }
          : undefined
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update the tip.');
    } finally {
      setDeciding(null);
    }
  };

  if (!tips) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }

  const pending = tips.filter((t) => t.status === 'pending');
  const decided = tips.filter((t) => t.status !== 'pending');

  return (
    <div className="space-y-8">
      <section aria-label="Pending review">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Pending review ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Queue is clear. Nice work.
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {pending.map((tip) => (
              <Card key={tip.id}>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-medium">{tip.title}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {tip.authorName} in {tip.category.name}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => moderate(tip, 'approved')}
                        disabled={deciding === tip.id}
                      >
                        <Check aria-hidden="true" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => moderate(tip, 'rejected')}
                        disabled={deciding === tip.id}
                      >
                        <X aria-hidden="true" /> Reject
                      </Button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {tip.content}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Recent decisions">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          All submissions ({decided.length})
        </h2>
        <div className="mt-3 space-y-2">
          {decided.map((tip) => (
            <div
              key={tip.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
            >
              <p className="min-w-0 flex-1 truncate text-sm font-medium">{tip.title}</p>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{tip.authorName}</span>
                <Badge
                  variant="outline"
                  className={
                    tip.status === 'approved'
                      ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-400'
                      : 'border-rose-500/40 text-rose-700 dark:text-rose-400'
                  }
                >
                  {tip.status === 'approved' ? 'Approved' : 'Rejected'}
                </Badge>
                <span className="flex items-center gap-1">
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                  {tip.score}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function GuidesTab() {
  const [guides, setGuides] = useState<AdminGuideRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ items: AdminGuideRow[] }>('/api/admin/guides')
      .then((data) => {
        if (!cancelled) setGuides(data.items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleFlag = async (guide: AdminGuideRow, field: 'published' | 'verified' | 'featured' | 'premium') => {
    const previous = guide[field];
    setGuides((prev) =>
      (prev ?? []).map((item) => (item.id === guide.id ? { ...item, [field]: !previous } : item))
    );
    try {
      await api(`/api/admin/guides/${guide.id}`, {
        method: 'PATCH',
        json: { [field]: !previous },
      });
    } catch (err) {
      setGuides((prev) =>
        (prev ?? []).map((item) => (item.id === guide.id ? { ...item, [field]: previous } : item))
      );
      toast.error(err instanceof Error ? err.message : 'Could not update the guide.');
    }
  };

  if (!guides) {
    return <Skeleton className="h-96 rounded-xl" />;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Toggle publication state, verification, featuring and Pro status. Changes apply instantly.
      </p>
      <div className="overflow-x-auto rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-64">Guide</TableHead>
              <TableHead>Topic</TableHead>
              <TableHead className="text-right">Views</TableHead>
              <TableHead className="text-right">Helpful</TableHead>
              <TableHead className="text-center">Published</TableHead>
              <TableHead className="text-center">Verified</TableHead>
              <TableHead className="text-center">Featured</TableHead>
              <TableHead className="text-center">Pro</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {guides.map((guide) => (
              <TableRow key={guide.id}>
                <TableCell className="max-w-72">
                  <p className="truncate font-medium">{guide.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatDate(guide.updatedAt)} · {guide.difficulty} · {guide.minutes} min
                  </p>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {guide.category.name}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {formatCompact(guide.views)}
                </TableCell>
                <TableCell className="text-right text-sm">{guide.helpfulCount}</TableCell>
                {(['published', 'verified', 'featured', 'premium'] as const).map((field) => (
                  <TableCell key={field} className="text-center">
                    <Switch
                      checked={guide[field]}
                      onCheckedChange={() => toggleFlag(guide, field)}
                      aria-label={`${field} toggle for ${guide.title}`}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function MembersTab() {
  const user = usePlatformStore((s) => s.user);
  const [members, setMembers] = useState<AdminUserRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<{ items: AdminUserRow[] }>('/api/admin/users')
      .then((data) => {
        if (!cancelled) setMembers(data.items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const changeRole = async (member: AdminUserRow, role: Role) => {
    try {
      const data = await api<{ user: AdminUserRow }>(`/api/admin/users/${member.id}`, {
        method: 'PATCH',
        json: { role },
      });
      setMembers((prev) =>
        (prev ?? []).map((item) => (item.id === member.id ? data.user : item))
      );
      toast.success(`${member.name} is now ${role}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not change the role.');
    }
  };

  const toggleBan = async (member: AdminUserRow) => {
    const next = !member.banned;
    try {
      const data = await api<{ user: AdminUserRow }>(`/api/admin/users/${member.id}`, {
        method: 'PATCH',
        json: { banned: next },
      });
      setMembers((prev) =>
        (prev ?? []).map((item) => (item.id === member.id ? data.user : item))
      );
      toast.success(
        next
          ? `${member.name} has been suspended`
          : `${member.name} has been reinstated`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update the member.');
    }
  };

  if (!members) {
    return <Skeleton className="h-96 rounded-xl" />;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {user?.role === 'admin'
          ? 'Roles control access: editors moderate and manage content, admins additionally manage members.'
          : 'Role management requires an admin account.'}
      </p>
      <div className="overflow-x-auto rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-56">Member</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead className="text-right">Reputation</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="min-w-36">Role</TableHead>
              <TableHead className="text-center">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => (
              <TableRow key={member.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                        {member.name
                          .split(' ')
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {member.name}
                        {member.id === user?.id && (
                          <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>
                        )}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      member.plan === 'free'
                        ? 'font-normal'
                        : 'border-amber-500/40 text-amber-700 dark:text-amber-400'
                    }
                  >
                    {member.plan}
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-sm">{member.reputation}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDate(member.createdAt)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-center gap-1.5">
                    {member.banned ? (
                      <Badge className="border-transparent bg-red-500/10 text-red-700 dark:text-red-400">
                        Suspended
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="font-normal">
                        Active
                      </Badge>
                    )}
                    {user?.role === 'admin' && member.id !== user.id && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => toggleBan(member)}
                        aria-label={
                          member.banned ? `Reinstate ${member.name}` : `Suspend ${member.name}`
                        }
                        title={member.banned ? 'Reinstate member' : 'Suspend member'}
                      >
                        {member.banned ? (
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ShieldOff className="h-4 w-4" aria-hidden="true" />
                        )}
                      </Button>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {user?.role === 'admin' && member.id !== user.id ? (
                    <Select value={member.role} onValueChange={(value) => changeRole(member, value as Role)}>
                      <SelectTrigger className="w-32" aria-label={`Role for ${member.name}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="member">member</SelectItem>
                        <SelectItem value="editor">editor</SelectItem>
                        <SelectItem value="admin">admin</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant="outline" className="font-normal">
                      {member.role}
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        Revenue figures are estimates based on current plan mix. Annual run rate if every paying
        member were on the yearly Pro plan:{' '}
        {formatCurrency((members.filter((m) => m.plan !== 'free').length || 0) * 58)}.
      </p>
    </div>
  );
}
