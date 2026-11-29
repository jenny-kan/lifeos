import {
  Sparkles,
  Wrench,
  PiggyBank,
  Cpu,
  HeartPulse,
  Briefcase,
  ChefHat,
  Plane,
  Users,
  type LucideIcon,
} from 'lucide-react';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  wrench: Wrench,
  'piggy-bank': PiggyBank,
  cpu: Cpu,
  'heart-pulse': HeartPulse,
  briefcase: Briefcase,
  'chef-hat': ChefHat,
  plane: Plane,
  users: Users,
};

export function getCategoryIcon(icon?: string | null): LucideIcon {
  if (icon && CATEGORY_ICONS[icon]) return CATEGORY_ICONS[icon];
  return Sparkles;
}
