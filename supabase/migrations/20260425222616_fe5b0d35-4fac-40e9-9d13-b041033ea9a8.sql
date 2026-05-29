ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS opening_hours jsonb NOT NULL DEFAULT '{
    "mon":{"open":"09:00","close":"18:00","closed":false},
    "tue":{"open":"09:00","close":"18:00","closed":false},
    "wed":{"open":"09:00","close":"18:00","closed":false},
    "thu":{"open":"09:00","close":"18:00","closed":false},
    "fri":{"open":"09:00","close":"18:00","closed":false},
    "sat":{"open":"10:00","close":"16:00","closed":false},
    "sun":{"open":"00:00","close":"00:00","closed":true}
  }'::jsonb;

-- Storage policies for business-covers bucket (owner-scoped uploads under {owner_id}/...)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Business covers public read'
  ) THEN
    CREATE POLICY "Business covers public read" ON storage.objects
      FOR SELECT USING (bucket_id = 'business-covers');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Owners upload covers'
  ) THEN
    CREATE POLICY "Owners upload covers" ON storage.objects
      FOR INSERT TO authenticated WITH CHECK (
        bucket_id = 'business-covers' AND auth.uid()::text = (storage.foldername(name))[1]
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Owners update own covers'
  ) THEN
    CREATE POLICY "Owners update own covers" ON storage.objects
      FOR UPDATE TO authenticated USING (
        bucket_id = 'business-covers' AND auth.uid()::text = (storage.foldername(name))[1]
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Owners delete own covers'
  ) THEN
    CREATE POLICY "Owners delete own covers" ON storage.objects
      FOR DELETE TO authenticated USING (
        bucket_id = 'business-covers' AND auth.uid()::text = (storage.foldername(name))[1]
      );
  END IF;
END $$;