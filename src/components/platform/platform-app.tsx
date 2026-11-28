'use client';

import { useEffect } from 'react';

import { api } from '@/lib/client-api';
import type { User } from '@/lib/types';
import { usePlatformStore } from '@/store/platform-store';
import { AboutView } from './about-view';
import { AccountView } from './account-view';
import { AdminView } from './admin-view';
import { AssistantWidget } from './assistant-widget';
import { AuthModal } from './auth-modal';
import { CommunityView } from './community-view';
import { CookieConsent } from './cookie-consent';
import { Footer } from './footer';
import GuideDetailView from './guide-detail-view';
import GuidesView from './guides-view';
import { Header } from './header';
import { HomeView } from './home-view';
import { PricingView } from './pricing-view';
import { PrivacyView } from './privacy-view';
import { ToolsView } from './tools-view';

function CurrentView() {
  const view = usePlatformStore((s) => s.view);
  switch (view) {
    case 'guides':
      return <GuidesView />;
    case 'guide':
      return <GuideDetailView />;
    case 'tools':
    case 'tool':
      return <ToolsView />;
    case 'community':
      return <CommunityView />;
    case 'pricing':
      return <PricingView />;
    case 'admin':
      return <AdminView />;
    case 'account':
      return <AccountView />;
    case 'about':
      return <AboutView />;
    case 'privacy':
      return <PrivacyView />;
    case 'home':
    default:
      return <HomeView />;
  }
}

export function PlatformApp() {
  const hydrateFromUrl = usePlatformStore((s) => s.hydrateFromUrl);
  const setUser = usePlatformStore((s) => s.setUser);
  const markUserLoaded = usePlatformStore((s) => s.markUserLoaded);

  useEffect(() => {
    hydrateFromUrl();
    api<{ user: User | null }>('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => {})
      .finally(() => markUserLoaded());

    const onPopState = () => hydrateFromUrl();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [hydrateFromUrl, setUser, markUserLoaded]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <Header />
      <main id="main-content" className="flex-1">
        <CurrentView />
      </main>
      <Footer />
      <AuthModal />
      <AssistantWidget />
      <CookieConsent />
    </div>
  );
}
