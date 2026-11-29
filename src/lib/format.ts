import { format, formatDistanceToNowStrict, parseISO } from 'date-fns';

export function formatCurrency(value: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2,
  }).format(value);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatDate(iso: string): string {
  try {
    return format(parseISO(iso), 'MMM d, yyyy');
  } catch {
    return iso;
  }
}

export function timeAgo(iso: string): string {
  try {
    return formatDistanceToNowStrict(parseISO(iso), { addSuffix: true });
  } catch {
    return iso;
  }
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function reputationLevel(reputation: number): { label: string; className: string } {
  if (reputation >= 300)
    return { label: 'Mentor', className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' };
  if (reputation >= 120)
    return { label: 'Expert', className: 'bg-teal-500/15 text-teal-700 dark:text-teal-400' };
  if (reputation >= 40)
    return { label: 'Trusted', className: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' };
  if (reputation >= 10)
    return { label: 'Contributor', className: 'bg-stone-500/15 text-stone-700 dark:text-stone-300' };
  return { label: 'New', className: 'bg-stone-500/10 text-stone-600 dark:text-stone-400' };
}
