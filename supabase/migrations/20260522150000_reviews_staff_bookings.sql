-- Platform staff: full review moderation + ensure bookings retained

DROP POLICY IF EXISTS "Owners or admins respond to reviews" ON public.reviews;
CREATE POLICY "Owners or admins respond to reviews"
ON public.reviews FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = reviews.business_id AND b.owner_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'moderator'::app_role)
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = reviews.business_id AND b.owner_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'moderator'::app_role)
);

DROP POLICY IF EXISTS "Platform staff insert reviews" ON public.reviews;
CREATE POLICY "Platform staff insert reviews"
ON public.reviews FOR INSERT
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'moderator'::app_role)
);

DROP POLICY IF EXISTS "Platform staff delete reviews" ON public.reviews;
CREATE POLICY "Platform staff delete reviews"
ON public.reviews FOR DELETE
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR public.has_role(auth.uid(), 'moderator'::app_role)
);
