-- Migration: Create business_products table for product catalog per business
create table if not exists public.business_products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  description text,
  price numeric,
  image_url text,
  category text,
  stock integer,
  is_active boolean default true,
  sort_order integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS
alter table public.business_products enable row level security;

-- RLS: businesses can select their own products, or platform admins can
create policy "Business can select own products" on public.business_products
  for select
  using (
    business_id is not null and (
      auth.uid() in (select owner_id from public.businesses where id = business_id)
      or
      exists (select 1 from public.business_staff where business_id = business_id and user_id = auth.uid() and role = 'manager')
      or
      exists (select 1 from auth.users where auth.users.id = auth.uid() and raw_user_meta_data->>'role' = 'admin')
    )
  );

create policy "Business can insert own products" on public.business_products
  for insert
  with check (
    auth.uid() in (select owner_id from public.businesses where id = business_id)
    or
    exists (select 1 from public.business_staff where business_id = business_id and user_id = auth.uid() and role = 'manager')
  );

create policy "Business can update own products" on public.business_products
  for update
  using (
    auth.uid() in (select owner_id from public.businesses where id = business_id)
    or
    exists (select 1 from public.business_staff where business_id = business_id and user_id = auth.uid() and role = 'manager')
  );

create policy "Business can delete own products" on public.business_products
  for delete
  using (
    auth.uid() in (select owner_id from public.businesses where id = business_id)
    or
    exists (select 1 from public.business_staff where business_id = business_id and user_id = auth.uid() and role = 'manager')
  );

-- Indexes
create index if not exists idx_business_products_business_id on public.business_products(business_id);
create index if not exists idx_business_products_is_active on public.business_products(is_active);
