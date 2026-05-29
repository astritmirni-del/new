-- verified_tier for businesses (blue / gold badges)
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS verified_tier text CHECK (verified_tier IS NULL OR verified_tier IN ('blue', 'gold'));

COMMENT ON COLUMN public.businesses.verified_tier IS 'null = unverified, blue | gold';

-- Profile views: only owners and platform staff can read counts
DROP POLICY IF EXISTS "Owners and staff read profile views" ON public.business_profile_views;
CREATE POLICY "Owners and staff read profile views" ON public.business_profile_views
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = business_id AND b.owner_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'moderator')
  );
