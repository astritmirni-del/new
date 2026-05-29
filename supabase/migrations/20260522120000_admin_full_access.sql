-- Full super-admin / moderator access for profiles and reviews

-- Profiles: moderators can read all profiles (admins already could)
DROP POLICY IF EXISTS "Profiles viewable by self or admin" ON public.profiles;
CREATE POLICY "Profiles viewable by self or platform staff"
ON public.profiles FOR SELECT
USING (
  auth.uid() = id
  OR public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'moderator'::app_role)
);

-- Reviews: platform staff can delete any review
DROP POLICY IF EXISTS "Platform staff delete reviews" ON public.reviews;
CREATE POLICY "Platform staff delete reviews"
ON public.reviews FOR DELETE
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'moderator'::app_role)
);
