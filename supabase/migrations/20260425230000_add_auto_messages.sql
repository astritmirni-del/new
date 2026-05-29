-- Migration: Create auto_messages table for business booking confirmations
create table if not exists public.auto_messages (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null default 'Konfirmim i rezervimit',
  message text not null,
  is_enabled boolean default true,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  
  unique(business_id)
);

-- Enable RLS
alter table public.auto_messages enable row level security;

-- RLS Policy: Businesses can view their own auto messages
create policy "Businesses can view own auto messages" on public.auto_messages
  for select
  using (
    auth.uid() in (
      select owner_id from public.businesses where id = business_id
    )
    or
    auth.uid() in (
      select user_id from public.business_staff where business_id = business_id and role = 'manager'
    )
    or
    exists (
      select 1 from auth.users where auth.users.id = auth.uid() and raw_user_meta_data->>'role' = 'admin'
    )
  );

-- RLS Policy: Businesses can update their own auto messages
create policy "Businesses can update own auto messages" on public.auto_messages
  for update
  using (
    auth.uid() in (
      select owner_id from public.businesses where id = business_id
    )
    or
    auth.uid() in (
      select user_id from public.business_staff where business_id = business_id and role = 'manager'
    )
    or
    exists (
      select 1 from auth.users where auth.users.id = auth.uid() and raw_user_meta_data->>'role' = 'admin'
    )
  );

-- RLS Policy: Businesses can insert their own auto messages
create policy "Businesses can insert auto messages" on public.auto_messages
  for insert
  with check (
    auth.uid() in (
      select owner_id from public.businesses where id = business_id
    )
    or
    auth.uid() in (
      select user_id from public.business_staff where business_id = business_id and role = 'manager'
    )
  );

-- Add booking_auto_message_sent column to bookings table
alter table public.bookings
add column if not exists auto_message_sent boolean default false,
add column if not exists auto_message_id uuid references public.auto_messages(id) on delete set null;

-- Create index for performance
create index if not exists idx_auto_messages_business_id on public.auto_messages(business_id);
create index if not exists idx_bookings_auto_message_sent on public.bookings(auto_message_sent) where auto_message_sent = false;
