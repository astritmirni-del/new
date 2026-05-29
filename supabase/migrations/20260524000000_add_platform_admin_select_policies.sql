-- Migration: Allow platform admins/moderators to SELECT key admin tables
-- Date: 2026-05-24
-- This migration enables SELECT access via RLS policies for users
-- who have an entry in public.user_roles with role = 'admin' or 'moderator'.

BEGIN;

-- Ensure RLS is enabled (no-op if already enabled)
ALTER TABLE IF EXISTS public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.reviews ENABLE ROW LEVEL SECURITY;

-- Businesses: allow platform admin/moderator to select all rows
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies p
    WHERE p.schemaname = 'public' AND p.tablename = 'businesses' AND p.polname = 'platform_admin_select_businesses'
  ) THEN
    CREATE POLICY platform_admin_select_businesses
      ON public.businesses
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM public.user_roles ur
          WHERE ur.user_id = auth.uid AND (ur.role = 'admin' OR ur.role = 'moderator')
        )
      );
  END IF;
END$$;

-- Bookings: allow platform admin/moderator to select all rows
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies p
    WHERE p.schemaname = 'public' AND p.tablename = 'bookings' AND p.polname = 'platform_admin_select_bookings'
  ) THEN
    CREATE POLICY platform_admin_select_bookings
      ON public.bookings
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM public.user_roles ur
          WHERE ur.user_id = auth.uid AND (ur.role = 'admin' OR ur.role = 'moderator')
        )
      );
  END IF;
END$$;

-- Reviews: allow platform admin/moderator to select all rows
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies p
    WHERE p.schemaname = 'public' AND p.tablename = 'reviews' AND p.polname = 'platform_admin_select_reviews'
  ) THEN
    CREATE POLICY platform_admin_select_reviews
      ON public.reviews
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM public.user_roles ur
          WHERE ur.user_id = auth.uid AND (ur.role = 'admin' OR ur.role = 'moderator')
        )
      );
  END IF;
END$$;

COMMIT;
