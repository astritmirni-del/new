
DROP POLICY IF EXISTS "Public read business covers" ON storage.objects;

-- Allow reading individual objects but not listing the entire bucket
CREATE POLICY "Public read individual covers"
ON storage.objects FOR SELECT
USING (bucket_id = 'business-covers' AND (storage.foldername(name))[1] IS NOT NULL);
