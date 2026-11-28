'use client';

import { useTheme } from 'next-themes';
import { LogOut, Menu, Moon, Shield, Sprout, Sun, User } from 'lucide-react';
import { toast } from 'sonner';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/client-api';
import { cn } from '@/lib/utils';
import { usePlatformStore, type View } from '@/store/platform-store';

const NAV_ITEMS: { view: View; label: string; active: View[] }[] = [
  { view: 'guides', label: 'Guides', active: ['guides', 'guide'] },
  { view: 'tools', label: 'Tools', active: ['tools', 'tool'] },
  { view: 'community', label: 'Community', active: ['community'] },
  { view: 'pricing', label: 'Pricing', active: ['pricing'] },
];

export function Header() {
  const view = usePlatformStore((s) => s.view);
  const user = usePlatformStore((s) => s.user);
  const userLoaded = usePlatformStore((s) => s.userLoaded);
  const navigate = usePlatformStore((s) => s.navigate);
  const setUser = usePlatformStore((s) => s.setUser);
  const openAuth = usePlatformStore((s) => s.openAuth);
  const { resolvedTheme, setTheme } = useTheme();

  const signOut = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // Session already gone — clear locally regardless.
    }
    setUser(null);
    toast('Signed out');
  };

  const initials = (name: string) =>
    name
      .split(' ')
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            aria-label="LifeOS home"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-sm">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight">LifeOS</span>
          </button>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active = item.active.includes(view);
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => navigate(item.view)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle theme"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            <Sun className="h-4 w-4 dark:hidden" aria-hidden="true" />
            <Moon className="hidden h-4 w-4 dark:block" aria-hidden="true" />
          </Button>

          {!userLoaded ? (
            <Skeleton className="h-9 w-24 rounded-lg" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  aria-label="Account menu"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                      {initials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-28 truncate text-sm font-medium sm:block">
                    {user.name.split(' ')[0]}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel>
                  <span className="text-sm font-medium">{user.name}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {user.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('account')}>
                  <User aria-hidden="true" />
                  Account
                </DropdownMenuItem>
                {(user.role === 'admin' || user.role === 'editor') && (
                  <DropdownMenuItem onClick={() => navigate('admin')}>
                    <Shield aria-hidden="true" />
                    Admin dashboard
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} variant="destructive">
                  <LogOut aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" onClick={() => openAuth('login')}>
                Sign in
              </Button>
              <Button onClick={() => openAuth('register')}>Get started</Button>
            </div>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-emerald-600 to-teal-500 text-white">
                    <Sprout className="h-4 w-4" aria-hidden="true" />
                  </span>
                  LifeOS
                </SheetTitle>
              </SheetHeader>
              <nav className="mt-2 flex flex-col gap-1 px-2" aria-label="Mobile">
                {NAV_ITEMS.map((item) => {
                  const active = item.active.includes(view);
                  return (
                    <button
                      key={item.view}
                      type="button"
                      onClick={() => navigate(item.view)}
                      className={cn(
                        'rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors',
                        active
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
                {!user && (
                  <div className="mt-4 flex flex-col gap-2 px-1">
                    <Button variant="outline" onClick={() => openAuth('login')}>
                      Sign in
                    </Button>
                    <Button onClick={() => openAuth('register')}>Create free account</Button>
                  </div>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
