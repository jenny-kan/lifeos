'use client';

import { create } from 'zustand';
import type { User } from '@/lib/types';

export type View =
  | 'home'
  | 'guides'
  | 'guide'
  | 'tools'
  | 'tool'
  | 'community'
  | 'pricing'
  | 'admin'
  | 'account'
  | 'about'
  | 'privacy';

const VIEWS: View[] = [
  'home',
  'guides',
  'guide',
  'tools',
  'tool',
  'community',
  'pricing',
  'admin',
  'account',
  'about',
  'privacy',
];

export type NavigateParams = Record<string, string | number | undefined>;

interface PlatformState {
  view: View;
  params: Record<string, string>;
  user: User | null;
  userLoaded: boolean;
  authModalOpen: boolean;
  authMode: 'login' | 'register';
  authNotice: string | null;
  assistantOpen: boolean;
  cookieBannerOpen: boolean;
  navigate: (view: View, params?: NavigateParams) => void;
  setParam: (key: string, value: string | undefined) => void;
  hydrateFromUrl: () => void;
  setUser: (user: User | null) => void;
  markUserLoaded: () => void;
  openAuth: (mode?: 'login' | 'register', notice?: string) => void;
  closeAuth: () => void;
  setAssistantOpen: (open: boolean) => void;
  setCookieBannerOpen: (open: boolean) => void;
}

function toUrl(view: View, params: Record<string, string>): string {
  const search = new URLSearchParams({ view, ...params });
  const query = search.toString();
  return query ? `/?${query}` : '/';
}

export const usePlatformStore = create<PlatformState>((set, get) => ({
  view: 'home',
  params: {},
  user: null,
  userLoaded: false,
  authModalOpen: false,
  authMode: 'login',
  authNotice: null,
  assistantOpen: false,
  cookieBannerOpen: false,

  navigate: (view, params = {}) => {
    const next: Record<string, string> = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') next[key] = String(value);
    }
    set({ view, params: next });
    // pushState so the browser back button moves between views.
    window.history.pushState({}, '', toUrl(view, next));
    window.scrollTo({ top: 0 });
  },

  setParam: (key, value) => {
    const { view, params } = get();
    const next = { ...params };
    if (value === undefined || value === '') delete next[key];
    else next[key] = value;
    set({ params: next });
    // Filter tweaks replace the current entry so history stays clean.
    window.history.replaceState({}, '', toUrl(view, next));
  },

  hydrateFromUrl: () => {
    if (typeof window === 'undefined') return;
    const search = new URLSearchParams(window.location.search);
    const viewParam = search.get('view') as View | null;
    const view = viewParam && VIEWS.includes(viewParam) ? viewParam : 'home';
    const params: Record<string, string> = {};
    search.forEach((value, key) => {
      if (key !== 'view') params[key] = value;
    });
    set({ view, params });
  },

  setUser: (user) => set({ user }),
  markUserLoaded: () => set({ userLoaded: true }),

  openAuth: (mode: 'login' | 'register' = 'login', notice?: string) =>
    set({ authModalOpen: true, authMode: mode, authNotice: notice ?? null }),
  closeAuth: () => set({ authModalOpen: false, authNotice: null }),

  setAssistantOpen: (assistantOpen) => set({ assistantOpen }),
  setCookieBannerOpen: (cookieBannerOpen) => set({ cookieBannerOpen }),
}));
