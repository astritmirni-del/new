-- Migration: Track daily business profile views
create table if not exists public.business_profile_views (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid null,
  viewer_ip inet null,
  created_at timestamptz default now()
);

alter table public.business_profile_views enable row level security;

create policy "Insert view if owner or anon" on public.business_profile_views
  for insert
  with check (
    true
  );

create index if not exists idx_bpviews_business_created_at on public.business_profile_views(business_id, created_at);
