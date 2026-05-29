ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS gallery_urls text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS show_service_prices boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_service_duration boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_service_workers boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'Admins update profiles'
  ) THEN
    CREATE POLICY "Admins update profiles"
    ON public.profiles
    FOR UPDATE
    USING (public.has_role(auth.uid(), 'admin'))
    WITH CHECK (public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'bookings' AND policyname = 'Admins create bookings'
  ) THEN
    CREATE POLICY "Admins create bookings"
    ON public.bookings
    FOR INSERT
    WITH CHECK (public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'bookings' AND policyname = 'Admins delete bookings'
  ) THEN
    CREATE POLICY "Admins delete bookings"
    ON public.bookings
    FOR DELETE
    USING (public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;