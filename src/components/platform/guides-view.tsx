'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SearchX } from 'lucide-react';

import { GuideCard } from '@/components/platform/guide-card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/client-api';
import { getCategoryIcon } from '@/lib/icon-map';
import type { Category, GuideListResponse } from '@/lib/types';
import { cn } from '@/lib/utils';
import { usePlatformStore } from '@/store/platform-store';

const PAGE_SIZE = 9;

const SORT_OPTIONS = [
  { value: 'helpful', label: 'Most helpful' },
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most viewed' },
  { value: 'featured', label: 'Featured' },
] as const;

const PREMIUM_OPTIONS = [
  { value: 'all', label: 'All', param: undefined },
  { value: 'false', label: 'Free', param: 'false' },
  { value: 'true', label: 'Pro', param: 'true' },
] as const;

const DIFFICULTY_OPTIONS = [
  { value: 'all', label: 'All difficulties' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
] as const;

interface CategoriesFetch {
  categories: Category[] | null;
}

interface GuidesFetch {
  key: string;
  data: GuideListResponse;
}

interface GuidesError {
  key: string;
  message: string;
}

export default function GuidesView() {
  const params = usePlatformStore((s) => s.params);
  const navigate = usePlatformStore((s) => s.navigate);
  const setParam = usePlatformStore((s) => s.setParam);

  const q = params.q ?? '';
  const activeCategory = params.cat;
  const difficulty = params.difficulty;
  const sort = params.sort ?? 'featured';
  const premium = params.premium === 'true' || params.premium === 'false' ? params.premium : undefined;
  const page = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);

  const [search, setSearch] = useState(q);
  const [lastQ, setLastQ] = useState(q);
  const [categoriesFetch, setCategoriesFetch] = useState<CategoriesFetch | null>(null);
  const [guidesFetch, setGuidesFetch] = useState<GuidesFetch | null>(null);
  const [guidesError, setGuidesError] = useState<GuidesError | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  // Adjust the search input when the q param changes from the outside (e.g. browser back).
  if (q !== lastQ) {
    setLastQ(q);
    setSearch(q);
  }

  const filterKey = JSON.stringify([
    reloadCount,
    q,
    activeCategory ?? '',
    difficulty ?? '',
    sort,
    premium ?? '',
    page,
  ]);

  const categories = categoriesFetch?.categories ?? null;
  const categoriesFailed = categoriesFetch !== null && categoriesFetch.categories === null;
  const categoriesLoading = categories === null && !categoriesFailed;

  const result = guidesFetch?.key === filterKey ? guidesFetch.data : null;
  const error = guidesError?.key === filterKey ? guidesError.message : null;
  const loading = result === null && error === null;

  // Debounce search input into the q param.
  useEffect(() => {
    if (search === q) return;
    const timer = window.setTimeout(() => {
      setParam('q', search === '' ? undefined : search);
      setParam('page', undefined);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, q, setParam]);

  // Fetch the category list once on mount.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    api<{ categories: Category[] }>('/api/categories', { signal: controller.signal })
      .then((data) => {
        if (active) setCategoriesFetch({ categories: data.categories });
      })
      .catch(() => {
        if (active && !controller.signal.aborted) setCategoriesFetch({ categories: null });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  // Fetch guides whenever a filter param changes.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const query = new URLSearchParams();
    if (q) query.set('q', q);
    if (activeCategory) query.set('category', activeCategory);
    if (difficulty) query.set('difficulty', difficulty);
    if (premium) query.set('premium', premium);
    query.set('sort', sort);
    query.set('page', String(page));
    query.set('pageSize', String(PAGE_SIZE));
    api<GuideListResponse>(`/api/guides?${query.toString()}`, { signal: controller.signal })
      .then((data) => {
        if (active) setGuidesFetch({ key: filterKey, data });
      })
      .catch((err: unknown) => {
        if (!active || controller.signal.aborted) return;
        setGuidesError({
          key: filterKey,
          message: err instanceof ApiError ? err.message : 'Failed to load guides. Please try again.',
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [filterKey]);

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setParam('q', search === '' ? undefined : search);
    setParam('page', undefined);
  };

  const handleClearFilters = () => {
    setSearch('');
    navigate('guides');
  };

  const pillClasses =
    'inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Guides library</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Learn something practical
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Step-by-step, editor-verified guides for fixing, saving and living better.
        </p>
      </header>

      <form className="mt-8" role="search" onSubmit={handleSearchSubmit}>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search guides, e.g. toilet, passwords, meal prep"
            aria-label="Search guides"
            className="h-11 pl-10"
          />
        </div>
      </form>

      <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
        {categoriesLoading
          ? Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-24 rounded-full" />
            ))
          : (
            <>
              <button
                type="button"
                onClick={() => {
                  setParam('cat', undefined);
                  setParam('page', undefined);
                }}
                aria-pressed={!activeCategory}
                className={cn(
                  pillClasses,
                  !activeCategory
                    ? 'border-transparent bg-primary text-primary-foreground'
                    : 'border-border bg-card hover:border-primary/40'
                )}
              >
                All
              </button>
              {(categories ?? []).map((category) => {
                const CategoryIcon = getCategoryIcon(category.icon);
                const active = activeCategory === category.slug;
                return (
                  <button
                    key={category.slug}
                    type="button"
                    onClick={() => {
                      setParam('cat', category.slug);
                      setParam('page', undefined);
                    }}
                    aria-pressed={active}
                    className={cn(
                      pillClasses,
                      active
                        ? 'border-transparent bg-primary text-primary-foreground'
                        : 'border-border bg-card hover:border-primary/40'
                    )}
                  >
                    <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {category.name}
                    <span
                      className={cn('text-xs', active ? 'text-primary-foreground/70' : 'text-muted-foreground')}
                    >
                      ({category.guideCount})
                    </span>
                  </button>
                );
              })}
            </>
          )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Select
          value={difficulty ?? 'all'}
          onValueChange={(value) => {
            setParam('difficulty', value === 'all' ? undefined : value);
            setParam('page', undefined);
          }}
        >
          <SelectTrigger className="w-[170px]" aria-label="Filter by difficulty">
            <SelectValue placeholder="All difficulties" />
          </SelectTrigger>
          <SelectContent>
            {DIFFICULTY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={sort}
          onValueChange={(value) => {
            setParam('sort', value === 'featured' ? undefined : value);
            setParam('page', undefined);
          }}
        >
          <SelectTrigger className="w-[160px]" aria-label="Sort guides">
            <SelectValue placeholder="Featured" />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div
          className="flex items-center gap-0.5 rounded-md border bg-card p-0.5"
          role="group"
          aria-label="Filter by access"
        >
          {PREMIUM_OPTIONS.map((option) => {
            const active = (premium ?? 'all') === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setParam('premium', option.param);
                  setParam('page', undefined);
                }}
                aria-pressed={active}
                className={cn(
                  'h-8 rounded-[5px] px-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-8 text-sm text-muted-foreground" aria-live="polite">
        {error
          ? 'Could not load guides.'
          : result
            ? `${result.total} ${result.total === 1 ? 'guide' : 'guides'}`
            : 'Loading guides…'}
      </p>

      {loading ? (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: PAGE_SIZE }).map((_, index) => (
            <Skeleton key={index} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={() => setReloadCount((n) => n + 1)}>
              <RotateCcw />
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : (result?.items.length ?? 0) === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <SearchX className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold">No guides match your filters</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different search term or clear the active filters.
          </p>
          <Button variant="outline" className="mt-4" onClick={handleClearFilters}>
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result?.items.map((guide) => (
              <GuideCard
                key={guide.id}
                guide={guide}
                onOpen={() => navigate('guide', { slug: guide.slug })}
              />
            ))}
          </div>

          {result && result.pages > 1 && (
            <nav className="mt-8 flex items-center justify-between" aria-label="Pagination">
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous page"
                disabled={result.page <= 1}
                onClick={() => setParam('page', String(result.page - 1))}
              >
                <ChevronLeft />
              </Button>
              <p className="text-sm text-muted-foreground">
                Page {result.page} of {result.pages}
              </p>
              <Button
                variant="outline"
                size="icon"
                aria-label="Next page"
                disabled={result.page >= result.pages}
                onClick={() => setParam('page', String(result.page + 1))}
              >
                <ChevronRight />
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
