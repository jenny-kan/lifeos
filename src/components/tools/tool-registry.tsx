'use client';

import type { ComponentType } from 'react';
import dynamic from 'next/dynamic';
import {
  Globe,
  KeyRound,
  Landmark,
  PiggyBank,
  Receipt,
  Ruler,
  Timer,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';

export interface ToolProps {
  initialState?: unknown;
  onStateChange?: (state: Record<string, unknown>) => void;
}

export interface ToolMeta {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  icon: LucideIcon;
  group: 'Security' | 'Finance' | 'Focus' | 'Utilities';
  component: ComponentType<ToolProps>;
}

function ToolSkeleton() {
  return (
    <div className="h-96 animate-pulse rounded-xl bg-muted" aria-label="Loading tool" role="status" />
  );
}

const PasswordGeneratorTool = dynamic(() => import('./password-generator-tool'), {
  loading: ToolSkeleton,
});
const SavingsGoalTool = dynamic(() => import('./savings-goal-tool'), { loading: ToolSkeleton });
const LoanCalculatorTool = dynamic(() => import('./loan-calculator-tool'), {
  loading: ToolSkeleton,
});
const CompoundGrowthTool = dynamic(() => import('./compound-growth-tool'), {
  loading: ToolSkeleton,
});
const PomodoroTool = dynamic(() => import('./pomodoro-tool'), { loading: ToolSkeleton });
const UnitConverterTool = dynamic(() => import('./unit-converter-tool'), { loading: ToolSkeleton });
const SubscriptionAuditTool = dynamic(() => import('./subscription-audit-tool'), {
  loading: ToolSkeleton,
});
const TimeZonePlannerTool = dynamic(() => import('./timezone-planner-tool'), {
  loading: ToolSkeleton,
});

export const TOOLS: ToolMeta[] = [
  {
    slug: 'password-generator',
    name: 'Password Generator',
    tagline: 'Create strong, unique passwords and check strength.',
    description:
      'Generate cryptographically secure passwords, tune length and character sets, and check any password — everything happens locally in your browser.',
    icon: KeyRound,
    group: 'Security',
    component: PasswordGeneratorTool,
  },
  {
    slug: 'savings-goal',
    name: 'Savings Goal Planner',
    tagline: 'See exactly when you will reach your goal.',
    description:
      'Project savings with monthly contributions and compound interest, and find the monthly amount any deadline requires.',
    icon: PiggyBank,
    group: 'Finance',
    component: SavingsGoalTool,
  },
  {
    slug: 'loan-calculator',
    name: 'Loan Calculator',
    tagline: 'Monthly payments, interest and early payoff.',
    description:
      'Model any loan or mortgage: the monthly payment, total interest, and how extra payments shorten the payoff.',
    icon: Landmark,
    group: 'Finance',
    component: LoanCalculatorTool,
  },
  {
    slug: 'compound-growth',
    name: 'Compound Growth Projector',
    tagline: 'Watch contributions and interest compound.',
    description:
      'Project investments over decades — nominal and inflation-adjusted — to see the real power of consistency.',
    icon: TrendingUp,
    group: 'Finance',
    component: CompoundGrowthTool,
  },
  {
    slug: 'pomodoro',
    name: 'Pomodoro Focus Timer',
    tagline: 'Focus in intervals, break with intention.',
    description:
      'A configurable focus and break timer that tracks sessions and minutes so deep work becomes a habit.',
    icon: Timer,
    group: 'Focus',
    component: PomodoroTool,
  },
  {
    slug: 'unit-converter',
    name: 'Unit Converter',
    tagline: 'Convert length, weight, volume and more.',
    description:
      'Fast, precise conversions across six categories with common-conversion shortcuts.',
    icon: Ruler,
    group: 'Utilities',
    component: UnitConverterTool,
  },
  {
    slug: 'subscription-audit',
    name: 'Subscription Audit',
    tagline: 'Find the true annual cost of your subscriptions.',
    description:
      'List recurring charges and see monthly and annual totals, a category breakdown, and where to cut first.',
    icon: Receipt,
    group: 'Finance',
    component: SubscriptionAuditTool,
  },
  {
    slug: 'timezone-planner',
    name: 'Time Zone Planner',
    tagline: 'Find meeting times that work everywhere.',
    description:
      'Compare up to four time zones and surface the best overlap windows for remote teams and family calls.',
    icon: Globe,
    group: 'Utilities',
    component: TimeZonePlannerTool,
  },
];

export function getTool(slug: string | undefined): ToolMeta | undefined {
  if (!slug) return undefined;
  return TOOLS.find((tool) => tool.slug === slug);
}
