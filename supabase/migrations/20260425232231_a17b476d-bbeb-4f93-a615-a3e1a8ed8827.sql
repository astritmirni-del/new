-- Loyalty configuration on businesses
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS loyalty_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS loyalty_rate numeric NOT NULL DEFAULT 5;

-- Loyalty accounts (one per user)
CREATE TABLE IF NOT EXISTS public.loyalty_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  points_balance integer NOT NULL DEFAULT 0,
  lifetime_points integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.loyalty_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own loyalty"
ON public.loyalty_accounts FOR SELECT
USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "System inserts loyalty"
ON public.loyalty_accounts FOR INSERT
WITH CHECK (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users update own loyalty"
ON public.loyalty_accounts FOR UPDATE
USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- Loyalty transactions
CREATE TABLE IF NOT EXISTS public.loyalty_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  business_id uuid,
  booking_id uuid,
  points integer NOT NULL,
  type text NOT NULL DEFAULT 'earn',
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_tx_user ON public.loyalty_transactions(user_id, created_at DESC);

ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own loyalty tx"
ON public.loyalty_transactions FOR SELECT
USING (
  auth.uid() = user_id
  OR (business_id IS NOT NULL AND EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_id AND b.owner_id = auth.uid()))
  OR has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Authenticated insert loyalty tx"
ON public.loyalty_transactions FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- Award trigger: when booking moves to completed
CREATE OR REPLACE FUNCTION public.award_loyalty_on_completed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  biz RECORD;
  earned integer;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed' THEN
    SELECT loyalty_enabled, loyalty_rate, name INTO biz FROM businesses WHERE id = NEW.business_id;
    IF biz.loyalty_enabled AND COALESCE(NEW.total_price, 0) > 0 THEN
      earned := GREATEST(1, FLOOR(NEW.total_price * biz.loyalty_rate / 100)::int);
      INSERT INTO loyalty_accounts (user_id, points_balance, lifetime_points)
      VALUES (NEW.user_id, earned, earned)
      ON CONFLICT (user_id) DO UPDATE
        SET points_balance = loyalty_accounts.points_balance + earned,
            lifetime_points = loyalty_accounts.lifetime_points + earned,
            updated_at = now();
      INSERT INTO loyalty_transactions (user_id, business_id, booking_id, points, type, description)
      VALUES (NEW.user_id, NEW.business_id, NEW.id, earned, 'earn',
              'Cashback nga ' || COALESCE(biz.name, 'biznes'));
      INSERT INTO notifications (user_id, type, title, message, link)
      VALUES (NEW.user_id, 'loyalty_earn', '+' || earned || ' pikë',
              'Fitove ' || earned || ' pikë nga rezervimi.', '/profile');
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_award_loyalty ON public.bookings;
CREATE TRIGGER trg_award_loyalty
AFTER UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.award_loyalty_on_completed();