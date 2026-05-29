-- Profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS trust_score integer NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS theme text NOT NULL DEFAULT 'light',
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS referral_code text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_language_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_language_check CHECK (language IN ('sq','en','mk'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_referral_code_key ON public.profiles(referral_code) WHERE referral_code IS NOT NULL;

-- Businesses
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS trust_score integer NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS is_on_holiday boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS holiday_until timestamptz,
  ADD COLUMN IF NOT EXISTS cancellation_window_hours integer NOT NULL DEFAULT 24,
  ADD COLUMN IF NOT EXISTS instant_approval boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS subcategory text,
  ADD COLUMN IF NOT EXISTS amenities jsonb NOT NULL DEFAULT '{"parking":false,"wifi":false,"card_payment":false,"home_service":false,"delivery":false}'::jsonb,
  ADD COLUMN IF NOT EXISTS badges text[] NOT NULL DEFAULT ARRAY[]::text[];

-- Bookings
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS rescheduled_from uuid,
  ADD COLUMN IF NOT EXISTS cancellation_reason text;

-- Favorites
CREATE TABLE IF NOT EXISTS public.user_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, business_id)
);
ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own favorites" ON public.user_favorites;
CREATE POLICY "Users manage own favorites" ON public.user_favorites
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Blacklist
CREATE TABLE IF NOT EXISTS public.business_blacklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(business_id, user_id)
);
ALTER TABLE public.business_blacklist ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owners/admin manage blacklist" ON public.business_blacklist;
CREATE POLICY "Owners/admin manage blacklist" ON public.business_blacklist
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_blacklist.business_id AND b.owner_id = auth.uid())
    OR has_role(auth.uid(),'admin'::app_role)
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_blacklist.business_id AND b.owner_id = auth.uid())
    OR has_role(auth.uid(),'admin'::app_role)
  );

-- Support tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  category text NOT NULL DEFAULT 'general',
  priority text NOT NULL DEFAULT 'normal',
  status text NOT NULL DEFAULT 'open',
  subject text NOT NULL,
  message text NOT NULL,
  admin_response text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users see own tickets or staff sees all" ON public.support_tickets;
CREATE POLICY "Users see own tickets or staff sees all" ON public.support_tickets
  FOR SELECT USING (
    auth.uid() = user_id
    OR has_role(auth.uid(),'admin'::app_role)
    OR has_role(auth.uid(),'moderator'::app_role)
  );
DROP POLICY IF EXISTS "Users create own tickets" ON public.support_tickets;
CREATE POLICY "Users create own tickets" ON public.support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Staff update tickets" ON public.support_tickets;
CREATE POLICY "Staff update tickets" ON public.support_tickets
  FOR UPDATE USING (
    has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'moderator'::app_role)
  );

DROP TRIGGER IF EXISTS tg_support_tickets_updated ON public.support_tickets;
CREATE TRIGGER tg_support_tickets_updated
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- VIP suggestions (no_show now exists)
CREATE OR REPLACE FUNCTION public.suggest_vip_users()
RETURNS TABLE(user_id uuid, full_name text, completed_bookings bigint, cancelled_bookings bigint, trust_score integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.full_name,
    COUNT(b.id) FILTER (WHERE b.status = 'completed')::bigint AS completed_bookings,
    COUNT(b.id) FILTER (WHERE b.status IN ('cancelled','no_show'))::bigint AS cancelled_bookings,
    p.trust_score
  FROM public.profiles p
  LEFT JOIN public.bookings b ON b.user_id = p.id
  WHERE p.vip_tier = 'none'
  GROUP BY p.id
  HAVING COUNT(b.id) FILTER (WHERE b.status = 'completed') >= 5
     AND COUNT(b.id) FILTER (WHERE b.status IN ('cancelled','no_show')) <= 1
     AND p.trust_score >= 70
  ORDER BY completed_bookings DESC
  LIMIT 50;
$$;