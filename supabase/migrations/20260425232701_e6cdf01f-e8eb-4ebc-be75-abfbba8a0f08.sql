-- Reviews enhancements
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS photos text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS owner_response text,
  ADD COLUMN IF NOT EXISTS owner_response_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false;

-- Allow business owners and admins to update reviews (for owner_response / hiding)
DROP POLICY IF EXISTS "Owners or admins respond to reviews" ON public.reviews;
CREATE POLICY "Owners or admins respond to reviews"
ON public.reviews FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM businesses b WHERE b.id = reviews.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'moderator'::app_role)
);

-- Storage bucket for review photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('review-photos', 'review-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
DROP POLICY IF EXISTS "Review photos public read" ON storage.objects;
CREATE POLICY "Review photos public read"
ON storage.objects FOR SELECT
USING (bucket_id = 'review-photos');

DROP POLICY IF EXISTS "Users upload own review photos" ON storage.objects;
CREATE POLICY "Users upload own review photos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'review-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users update own review photos" ON storage.objects;
CREATE POLICY "Users update own review photos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'review-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users delete own review photos" ON storage.objects;
CREATE POLICY "Users delete own review photos"
ON storage.objects FOR DELETE
USING (bucket_id = 'review-photos' AND auth.uid()::text = (storage.foldername(name))[1]);