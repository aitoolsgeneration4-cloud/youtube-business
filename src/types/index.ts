export type UserRole = 'user' | 'admin';
export type PlanTier = 'free' | 'pro' | 'business';
export type AccountStatus = 'active' | 'blocked';

export interface BusinessInfo {
  businessName: string;
  businessCategory: string;
  targetAudience: string;
  country: string;
  language: string;
  channelDescription: string;
  productsOrServices: string;
  brandColors: string;
  contentType: string;
  marketingGoals: string;
}

export interface UserProfile extends BusinessInfo {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  plan: PlanTier;
  status: AccountStatus;
  generationsUsed: number;
  youtubeChannelTitle?: string;
  youtubeChannelId?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type ProjectStatus = 'draft' | 'in_progress' | 'ready' | 'archived';

export interface ProjectRecord {
  id: string;
  ownerId: string;
  title: string;
  toolId: string;
  category: string;
  status: ProjectStatus;
  content: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface GenerationRecord {
  id: string;
  ownerId: string;
  toolId: string;
  toolName: string;
  promptSummary: string;
  outputText: string;
  imageUrl?: string;
  provider: string;
  createdAt: unknown;
}

export interface DownloadRecord {
  id: string;
  ownerId: string;
  title: string;
  format: string;
  sourceTool: string;
  createdAt: unknown;
}

export type ChannelItemStatus = 'idea' | 'scripted' | 'scheduled' | 'published';
export type VideoVisibility = 'public' | 'unlisted' | 'private';

export interface ChannelItem {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  tags: string;
  thumbnailUrl?: string;
  status: ChannelItemStatus;
  scheduledDate?: string;
  visibility: VideoVisibility;
  youtubeVideoId?: string;
  views: number;
  ctr: number;
  watchTimeHours: number;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface BusinessPromoRecord {
  id: string;
  ownerId: string;
  businessName: string;
  ctaType: string;
  headline: string;
  caption: string;
  productDescription: string;
  hashtags: string;
  imageUrl?: string;
  createdAt: unknown;
}

export interface PaymentRecord {
  id: string;
  ownerId: string;
  userEmail: string;
  planId: PlanTier;
  amountCents: number;
  currency: string;
  provider: string;
  status: 'succeeded' | 'pending' | 'refunded' | 'failed';
  createdAt: unknown;
}

export interface PlanDefinition {
  id: PlanTier;
  name: string;
  audience: string;
  priceMonthly: number;
  generationLimit: number;
  projectLimit: number;
  features: string[];
}

export interface SiteContentConfig {
  heroHeadline: string;
  heroSubheadline: string;
  primaryCtaLabel: string;
  announcementNote: string;
}

export interface ToolToggleConfig {
  disabledToolIds: string[];
}
