
-- Customer notes & tagging per business
CREATE TABLE IF NOT EXISTS public.customer_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  note text,
  tags text[] NOT NULL DEFAULT ARRAY[]::text[],
  is_vip boolean NOT NULL DEFAULT false,
  is_problematic boolean NOT NULL DEFAULT false,
  is_silent_blocked boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, customer_id)
);

ALTER TABLE public.customer_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner/admin manage customer notes"
ON public.customer_notes FOR ALL
USING (
  EXISTS (SELECT 1 FROM businesses b WHERE b.id = customer_notes.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'moderator'::app_role)
)
WITH CHECK (
  EXISTS (SELECT 1 FROM businesses b WHERE b.id = customer_notes.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
);

CREATE TRIGGER customer_notes_updated_at
BEFORE UPDATE ON public.customer_notes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Business operating modes (holiday/vacation/owner absence)
CREATE TABLE IF NOT EXISTS public.business_modes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  mode text NOT NULL CHECK (mode IN ('holiday','vacation','owner_absence','reduced_hours','closed_temporarily')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  reason text,
  message_to_customers text,
  block_new_bookings boolean NOT NULL DEFAULT true,
  notify_existing boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.business_modes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Modes public read"
ON public.business_modes FOR SELECT USING (true);

CREATE POLICY "Owner/admin manage modes"
ON public.business_modes FOR ALL
USING (
  EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_modes.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_modes.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
);

-- Reactivation campaigns for lost customers
CREATE TABLE IF NOT EXISTS public.reactivation_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  name text NOT NULL,
  target_segment text NOT NULL DEFAULT 'inactive_30d',
  message text NOT NULL,
  discount_percent integer NOT NULL DEFAULT 0,
  channel text NOT NULL DEFAULT 'in_app',
  status text NOT NULL DEFAULT 'draft',
  recipients_count integer NOT NULL DEFAULT 0,
  conversion_count integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);

ALTER TABLE public.reactivation_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner/admin manage reactivation"
ON public.reactivation_campaigns FOR ALL
USING (
  EXISTS (SELECT 1 FROM businesses b WHERE b.id = reactivation_campaigns.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  EXISTS (SELECT 1 FROM businesses b WHERE b.id = reactivation_campaigns.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
);

-- Daily metrics cache
CREATE TABLE IF NOT EXISTS public.business_metrics_daily (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  metric_date date NOT NULL,
  bookings_total integer NOT NULL DEFAULT 0,
  bookings_completed integer NOT NULL DEFAULT 0,
  bookings_cancelled integer NOT NULL DEFAULT 0,
  bookings_no_show integer NOT NULL DEFAULT 0,
  revenue numeric NOT NULL DEFAULT 0,
  new_customers integer NOT NULL DEFAULT 0,
  returning_customers integer NOT NULL DEFAULT 0,
  reviews_count integer NOT NULL DEFAULT 0,
  avg_rating numeric NOT NULL DEFAULT 0,
  conversion_rate numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, metric_date)
);

ALTER TABLE public.business_metrics_daily ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner/admin view metrics"
ON public.business_metrics_daily FOR SELECT
USING (
  EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_metrics_daily.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
  OR has_role(auth.uid(), 'moderator'::app_role)
);

-- Admin actions log (audit)
CREATE TABLE IF NOT EXISTS public.admin_actions_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  target_type text NOT NULL,
  target_id uuid NOT NULL,
  action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_actions_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view actions log"
ON public.admin_actions_log FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'moderator'::app_role));

CREATE POLICY "Admins write actions log"
ON public.admin_actions_log FOR INSERT
WITH CHECK (auth.uid() = admin_id AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'moderator'::app_role)));

CREATE INDEX IF NOT EXISTS idx_admin_actions_target ON public.admin_actions_log (target_type, target_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_metrics_business_date ON public.business_metrics_daily (business_id, metric_date DESC);
CREATE INDEX IF NOT EXISTS idx_modes_business_active ON public.business_modes (business_id, is_active);
CREATE INDEX IF NOT EXISTS idx_customer_notes_business ON public.customer_notes (business_id, customer_id);
