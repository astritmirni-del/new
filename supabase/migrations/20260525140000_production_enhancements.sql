-- UPIO production schema enhancements

-- Verified tier (businesses)
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS verified_tier text CHECK (verified_tier IS NULL OR verified_tier IN ('blue', 'gold'));

-- Deposit: refundable flag
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS deposit_refundable boolean NOT NULL DEFAULT true;

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS deposit_refundable boolean,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid';

COMMENT ON COLUMN public.bookings.payment_status IS 'unpaid | deposit_paid | paid | refunded';

-- Product gallery
ALTER TABLE public.business_products
  ADD COLUMN IF NOT EXISTS image_urls text[] NOT NULL DEFAULT '{}';

-- Support ticket replies
CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL,
  is_staff boolean NOT NULL DEFAULT false,
  attachment_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_ticket_messages_ticket ON public.support_ticket_messages(ticket_id, created_at);

ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ticket messages visible to participant or staff"
  ON public.support_ticket_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id AND (t.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
    )
  );

CREATE POLICY "Users reply on own tickets"
  ON public.support_ticket_messages FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND is_staff = false
    AND EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.user_id = auth.uid())
  );

CREATE POLICY "Staff reply on any ticket"
  ON public.support_ticket_messages FOR INSERT
  WITH CHECK (
    author_id = auth.uid()
    AND is_staff = true
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  );

-- Verification audit
CREATE TABLE IF NOT EXISTS public.verification_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('business', 'user')),
  target_id uuid NOT NULL,
  previous_tier text,
  new_tier text NOT NULL,
  changed_by uuid REFERENCES auth.users(id),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.verification_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff read verification history"
  ON public.verification_history FOR SELECT
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

CREATE POLICY "Staff insert verification history"
  ON public.verification_history FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

-- Fix business_products RLS (owner + admin)
DROP POLICY IF EXISTS "Business can select own products" ON public.business_products;
DROP POLICY IF EXISTS "Business can insert own products" ON public.business_products;
DROP POLICY IF EXISTS "Business can update own products" ON public.business_products;
DROP POLICY IF EXISTS "Business can delete own products" ON public.business_products;
DROP POLICY IF EXISTS "Products public read active" ON public.business_products;
DROP POLICY IF EXISTS "Owners manage products" ON public.business_products;

CREATE POLICY "Products public read active"
  ON public.business_products FOR SELECT
  USING (
    is_active = true
    OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'moderator')
  );

CREATE POLICY "Owners manage products"
  ON public.business_products FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_bookings_business_date ON public.bookings(business_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_user_status ON public.bookings(user_id, status);
CREATE INDEX IF NOT EXISTS idx_businesses_status_created ON public.businesses(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(status, created_at DESC);

-- Seed platform settings
INSERT INTO public.platform_settings (key, value, description) VALUES
  ('platform_name', '"UPIO"', 'Emri i platformës'),
  ('maintenance_mode', 'false', 'Modalitet mirëmbajtjeje'),
  ('default_language', '"sq"', 'Gjuha default'),
  ('default_timezone', '"Europe/Skopje"', 'Zona kohore'),
  ('default_commission_percent', '8', 'Komisioni % default'),
  ('max_bookings_per_user_day', '10', 'Kufi rezervimesh / ditë / përdorues'),
  ('currency', '"MKD"', 'Monedha'),
  ('require_email_verification', 'false', 'Kërko email të verifikuar për rezervim'),
  ('session_timeout_minutes', '10080', 'Sesioni (minuta)'),
  ('enable_push_notifications', 'true', 'Njoftime push'),
  ('enable_email_notifications', 'true', 'Njoftime email')
ON CONFLICT (key) DO NOTHING;
