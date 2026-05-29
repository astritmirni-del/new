-- Paketa / abonime për bizneset
CREATE TABLE IF NOT EXISTS public.business_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  sessions_total integer NOT NULL DEFAULT 1 CHECK (sessions_total > 0),
  price numeric,
  validity_days integer CHECK (validity_days IS NULL OR validity_days > 0),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_business_packages_business ON public.business_packages(business_id);

ALTER TABLE public.business_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active packages"
  ON public.business_packages FOR SELECT
  USING (is_active = true OR EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = business_packages.business_id AND b.owner_id = auth.uid()
  ) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Owners manage packages"
  ON public.business_packages FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = business_packages.business_id AND b.owner_id = auth.uid()
  ) OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = business_packages.business_id AND b.owner_id = auth.uid()
  ) OR public.has_role(auth.uid(), 'admin'::app_role));

-- Klientët me paketë aktive (shitje / abonim)
CREATE TABLE IF NOT EXISTS public.client_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  package_id uuid NOT NULL REFERENCES public.business_packages(id) ON DELETE RESTRICT,
  sessions_total integer NOT NULL CHECK (sessions_total > 0),
  sessions_remaining integer NOT NULL CHECK (sessions_remaining >= 0),
  purchased_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_client_packages_business ON public.client_packages(business_id);
CREATE INDEX IF NOT EXISTS idx_client_packages_user ON public.client_packages(user_id);

ALTER TABLE public.client_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own client packages"
  ON public.client_packages FOR SELECT
  USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = client_packages.business_id AND b.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Owners manage client packages"
  ON public.client_packages FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = client_packages.business_id AND b.owner_id = auth.uid()
  ) OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.businesses b
    WHERE b.id = client_packages.business_id AND b.owner_id = auth.uid()
  ) OR public.has_role(auth.uid(), 'admin'::app_role));

-- Depozitë opsionale në rezervim
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS deposit_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deposit_type text NOT NULL DEFAULT 'fixed',
  ADD COLUMN IF NOT EXISTS deposit_amount numeric,
  ADD COLUMN IF NOT EXISTS deposit_percent numeric;

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS deposit_amount numeric,
  ADD COLUMN IF NOT EXISTS deposit_paid boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.businesses.deposit_type IS 'fixed = shumë fikse MKD, percent = % e total_price';
