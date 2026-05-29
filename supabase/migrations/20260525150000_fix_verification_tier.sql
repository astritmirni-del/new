-- Fix verification tier: column + staff can update businesses/profiles

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS verified_tier text;

-- Drop old check if any, re-add flexible check
DO $$
BEGIN
  ALTER TABLE public.businesses DROP CONSTRAINT IF EXISTS businesses_verified_tier_check;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

ALTER TABLE public.businesses
  ADD CONSTRAINT businesses_verified_tier_check
  CHECK (verified_tier IS NULL OR verified_tier IN ('blue', 'gold'));

-- Platform staff (admin + moderator) may update any business (e.g. verification)
DROP POLICY IF EXISTS "Platform staff update businesses" ON public.businesses;
CREATE POLICY "Platform staff update businesses"
  ON public.businesses FOR UPDATE
  USING (
    auth.uid() = owner_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'moderator')
  )
  WITH CHECK (
    auth.uid() = owner_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'moderator')
  );

-- Moderators may update profiles (verification tier for users)
DROP POLICY IF EXISTS "Platform staff update profiles" ON public.profiles;
CREATE POLICY "Platform staff update profiles"
  ON public.profiles FOR UPDATE
  USING (
    auth.uid() = id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'moderator')
  )
  WITH CHECK (
    auth.uid() = id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'moderator')
  );
