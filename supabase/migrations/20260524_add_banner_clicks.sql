-- Create banner_clicks table
create table if not exists banner_clicks (
  id uuid default gen_random_uuid() primary key,
  banner_id uuid not null,
  clicked_at timestamptz not null default now(),
  metadata jsonb default '{}'::jsonb
);

create index if not exists idx_banner_clicks_banner_id on banner_clicks(banner_id);
