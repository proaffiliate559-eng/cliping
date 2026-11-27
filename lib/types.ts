// Types mirror the database tables from the business plan (see supabase/schema.sql).

export type Role = "brand" | "clipper" | "admin";
export type Platform = "youtube" | "instagram" | "tiktok";
export type KycStatus = "none" | "pending" | "verified";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  kyc_status: KycStatus;
  avatar: string; // initials / emoji
  upi?: string;
  pan?: string;
  referral_code?: string;
}

export interface SocialAccount {
  id: string;
  user_id: string;
  platform: Platform;
  handle: string;
  followers: number;
  account_created_at: string; // used by fraud rule #1 (30 days old)
  verified: boolean; // OAuth connected
}

export type CampaignStatus = "draft" | "live" | "paused" | "completed";

export interface Campaign {
  id: string;
  brand_id: string;
  title: string;
  brand_name: string;
  description: string;
  category: string;
  language: string;
  budget: number; // ₹ — clipper payout pool (escrow)
  spent: number; // ₹ paid to clippers so far
  rate_per_1k: number; // ₹ per 1,000 verified views
  max_payout_per_clip?: number;
  min_views_to_qualify: number;
  rules: string[];
  source_links: string[];
  platforms: Platform[];
  status: CampaignStatus;
  created_at: string;
  end_date: string;
  featured?: boolean;
  thumb: string; // gradient key
}

export type SubmissionStatus = "pending" | "approved" | "rejected" | "flagged";

export interface Submission {
  id: string;
  campaign_id: string;
  clipper_id: string;
  social_account_id: string;
  post_url: string;
  platform: Platform;
  status: SubmissionStatus;
  views: number; // latest verified views
  paid_views: number; // views already converted into earnings
  earned: number; // ₹ total earned
  reject_reason?: string;
  created_at: string;
  last_checked?: string;
}

export interface ViewSnapshot {
  id: string;
  submission_id: string;
  views: number;
  likes: number;
  comments: number;
  checked_at: string;
}

export type TxType = "deposit" | "fee" | "earning" | "withdrawal" | "refund" | "referral_bonus";

export interface Transaction {
  id: string;
  user_id: string;
  campaign_id?: string;
  submission_id?: string;
  type: TxType;
  amount: number; // always positive; direction implied by type
  note: string;
  created_at: string;
  release_at?: string; // earnings unlock after hold period
}

export type PayoutStatus = "requested" | "approved" | "paid" | "rejected";

export interface Payout {
  id: string;
  clipper_id: string;
  amount: number;
  method: string; // UPI id / bank
  status: PayoutStatus;
  reference_id?: string;
  created_at: string;
  first_payout: boolean; // plan: first 1–2 payouts approved manually
}

export type FlagReason =
  | "account_too_new"
  | "low_followers"
  | "low_engagement"
  | "view_spike"
  | "duplicate_clip";

export interface Flag {
  id: string;
  submission_id: string;
  reason: FlagReason;
  detail: string;
  decision?: "cleared" | "rejected";
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  text: string;
  created_at: string;
  read: boolean;
}

export interface DB {
  users: User[];
  social_accounts: SocialAccount[];
  campaigns: Campaign[];
  submissions: Submission[];
  view_snapshots: ViewSnapshot[];
  transactions: Transaction[];
  payouts: Payout[];
  flags: Flag[];
  notifications: Notification[];
}
