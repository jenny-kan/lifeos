// Shared API contract types for the LifeOS platform.
// Used by both backend route handlers and client components.

export type Role = 'member' | 'editor' | 'admin';
export type Plan = 'free' | 'pro' | 'lifetime';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type TipStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  plan: Plan;
  reputation: number;
  createdAt: string;
}

export interface CategoryRef {
  slug: string;
  name: string;
  icon: string;
}

export interface Category extends CategoryRef {
  id: string;
  description: string;
  guideCount: number;
}

export interface GuideSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: CategoryRef;
  difficulty: Difficulty;
  minutes: number;
  premium: boolean;
  featured: boolean;
  verified: boolean;
  views: number;
  helpfulCount: number;
  updatedAt: string;
}

export interface GuideStep {
  id: string;
  order: number;
  title: string;
  content: string;
  tip: string | null;
}

export interface GuideSource {
  title: string;
  url: string;
}

export interface GuideDetail extends GuideSummary {
  steps: GuideStep[];
  /** Number of steps withheld by the server-side premium gate (0 when unlocked). */
  lockedSteps: number;
  sources: GuideSource[];
  tags: string[];
  authorName: string | null;
  helpful: boolean;
  related: GuideSummary[];
}

export interface GuideListResponse {
  items: GuideSummary[];
  total: number;
  page: number;
  pages: number;
}

export interface TipSummary {
  id: string;
  title: string;
  content: string;
  category: { slug: string; name: string };
  authorName: string;
  authorReputation: number;
  score: number;
  createdAt: string;
  myVote: number;
  status: TipStatus;
}

export interface TipListResponse {
  items: TipSummary[];
  total: number;
}

export interface ToolConfigSummary {
  id: string;
  toolSlug: string;
  name: string;
  config: string;
  updatedAt: string;
}

export interface AdminStats {
  users: number;
  guides: number;
  tips: number;
  pendingTips: number;
  totalViews: number;
  proMembers: number;
  categories: { name: string; guides: number }[];
  topGuides: { title: string; slug: string; views: number; helpfulCount: number }[];
  recentUsers: { id: string; name: string; email: string; role: Role; createdAt: string }[];
}

export interface AdminGuideRow extends GuideSummary {
  published: boolean;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  plan: Plan;
  reputation: number;
  banned: boolean;
  createdAt: string;
}

export interface PublicStats {
  guides: number;
  members: number;
  tipsApproved: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
