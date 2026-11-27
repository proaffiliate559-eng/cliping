-- ClipKaro — Supabase / Postgres schema (business plan ke 8 main tables)
-- Run: supabase db push  (ya SQL editor me paste karo)

create type user_role as enum ('brand', 'clipper', 'admin');
create type kyc_status as enum ('none', 'pending', 'verified');
create type platform as enum ('youtube', 'instagram', 'tiktok');
create type campaign_status as enum ('draft', 'live', 'paused', 'completed');
create type submission_status as enum ('pending', 'approved', 'rejected', 'flagged');
create type tx_type as enum ('deposit', 'fee', 'earning', 'withdrawal', 'refund', 'referral_bonus');
create type payout_status as enum ('requested', 'approved', 'paid', 'rejected');
create type flag_reason as enum ('account_too_new', 'low_followers', 'low_engagement', 'view_spike', 'duplicate_clip');

-- 1. users (auth.users se 1:1)
create table public.users (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  phone text unique,
  email text unique,
  role user_role not null default 'clipper',
  kyc_status kyc_status not null default 'none',
  pan text,                -- encrypt at rest (pgsodium / vault)
  upi text,
  referral_code text unique,
  referred_by uuid references public.users,
  created_at timestamptz not null default now()
);

-- 2. social_accounts
create table public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users on delete cascade,
  platform platform not null,
  handle text not null,
  external_id text,                 -- IG user id / YT channel id
  followers int not null default 0,
  account_created_at timestamptz,   -- fraud rule #1
  access_token text,                -- store in vault; never expose to client
  verified boolean not null default false,
  unique (platform, external_id)    -- ek account sirf ek clipper ke paas
);

-- 3. campaigns
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.users,
  title text not null,
  description text,
  category text,
  language text default 'Hindi',
  budget numeric(12,2) not null check (budget >= 5000),
  spent numeric(12,2) not null default 0 check (spent <= budget),
  rate_per_1k numeric(8,2) not null check (rate_per_1k >= 10),
  max_payout_per_clip numeric(10,2),
  min_views_to_qualify int not null default 1000,
  rules text[] not null default '{}',
  source_links text[] not null default '{}',
  platforms platform[] not null,
  status campaign_status not null default 'draft',
  featured boolean not null default false,
  rights_attested_at timestamptz,   -- copyright attestation
  created_at timestamptz not null default now(),
  end_date timestamptz not null
);

-- 4. submissions
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns,
  clipper_id uuid not null references public.users,
  social_account_id uuid not null references public.social_accounts,
  post_url text not null,
  post_url_normalized text not null unique,  -- duplicate detection (rule #4)
  platform platform not null,
  status submission_status not null default 'pending',
  views bigint not null default 0,
  paid_views bigint not null default 0,
  earned numeric(12,2) not null default 0,
  reject_reason text,
  created_at timestamptz not null default now(),
  last_checked timestamptz
);
create index on public.submissions (campaign_id, status);
create index on public.submissions (clipper_id);

-- 5. view_snapshots (fraud ke liye zaroori)
create table public.view_snapshots (
  id bigint generated always as identity primary key,
  submission_id uuid not null references public.submissions on delete cascade,
  views bigint not null,
  likes bigint not null default 0,
  comments bigint not null default 0,
  checked_at timestamptz not null default now()
);
create index on public.view_snapshots (submission_id, checked_at desc);

-- 6. transactions — append-only ledger. Balances = SUM, kabhi UPDATE nahi.
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users,
  campaign_id uuid references public.campaigns,
  submission_id uuid references public.submissions,
  type tx_type not null,
  amount numeric(12,2) not null check (amount > 0),
  note text,
  gateway_ref text,                 -- Razorpay payment id etc.
  release_at timestamptz,           -- earnings: created_at + 7 days hold
  created_at timestamptz not null default now()
);
create index on public.transactions (user_id, created_at desc);

-- 7. payouts
create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  clipper_id uuid not null references public.users,
  amount numeric(12,2) not null check (amount >= 200),
  method text not null,
  status payout_status not null default 'requested',
  reference_id text,                -- RazorpayX / Cashfree payout id
  first_payout boolean not null default false,
  tds_deducted numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

-- 8. flags
create table public.flags (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions on delete cascade,
  reason flag_reason not null,
  detail text,
  decision text check (decision in ('cleared', 'rejected')),
  decided_by uuid references public.users,
  created_at timestamptz not null default now()
);

-- Wallet view
create view public.clipper_wallets as
select
  user_id,
  coalesce(sum(amount) filter (where type in ('earning','referral_bonus') and release_at > now()), 0) as on_hold,
  coalesce(sum(amount) filter (where type in ('earning','referral_bonus') and (release_at is null or release_at <= now())), 0)
    - coalesce(sum(amount) filter (where type = 'withdrawal'), 0) as available
from public.transactions
group by user_id;

-- ---------------------------------------------------------------- RLS
alter table public.users enable row level security;
alter table public.social_accounts enable row level security;
alter table public.campaigns enable row level security;
alter table public.submissions enable row level security;
alter table public.view_snapshots enable row level security;
alter table public.transactions enable row level security;
alter table public.payouts enable row level security;
alter table public.flags enable row level security;

create function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.users where id = auth.uid() and role = 'admin') $$;

create policy "self read" on public.users for select using (id = auth.uid() or public.is_admin());
create policy "self update" on public.users for update using (id = auth.uid());

create policy "own accounts" on public.social_accounts for all using (user_id = auth.uid() or public.is_admin());

create policy "live campaigns public" on public.campaigns for select using (status in ('live','completed') or brand_id = auth.uid() or public.is_admin());
-- campaign insert/update sirf Edge Function (payment ke baad) se, service role ke through.

create policy "submission visibility" on public.submissions for select using (
  clipper_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.campaigns c where c.id = campaign_id and c.brand_id = auth.uid())
);
create policy "clipper submits" on public.submissions for insert with check (clipper_id = auth.uid() and status = 'pending');

create policy "snapshot visibility" on public.view_snapshots for select using (
  exists (select 1 from public.submissions s join public.campaigns c on c.id = s.campaign_id
          where s.id = submission_id and (s.clipper_id = auth.uid() or c.brand_id = auth.uid()))
  or public.is_admin()
);

create policy "own ledger" on public.transactions for select using (user_id = auth.uid() or public.is_admin());
create policy "own payouts" on public.payouts for select using (clipper_id = auth.uid() or public.is_admin());
create policy "admin flags" on public.flags for all using (public.is_admin());
-- Money tables pe client se koi insert/update policy nahi: sab writes Edge Functions (service role) se.
