-- 1. Coupons table for business and super-admin created discount codes
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  assigned_user_id uuid NULL REFERENCES public.profiles(id),
  code text NOT NULL UNIQUE,
  title text,
  description text,
  coupon_type text NOT NULL DEFAULT 'percentage',
  value numeric NOT NULL DEFAULT 0,
  max_uses int NOT NULL DEFAULT 1,
  used_count int NOT NULL DEFAULT 0,
  barcode_data text,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin or manager manage coupons"
  ON public.coupons FOR ALL
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_business_access(business_id, 'manage_promotions', auth.uid())
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_business_access(business_id, 'manage_promotions', auth.uid())
  );

CREATE POLICY "Users view own coupons"
  ON public.coupons FOR SELECT
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR assigned_user_id = auth.uid()
    OR public.has_business_access(business_id, 'manage_promotions', auth.uid())
  );

CREATE INDEX IF NOT EXISTS idx_coupons_business_id ON public.coupons(business_id);
CREATE INDEX IF NOT EXISTS idx_coupons_assigned_user_id ON public.coupons(assigned_user_id);
CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons(code);

-- 2. Coupon redemption audit trail
CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  user_id uuid NULL REFERENCES public.profiles(id),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  redeemed_by uuid NOT NULL,
  status text NOT NULL,
  note text,
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin or business staff view redemptions"
  ON public.coupon_redemptions FOR SELECT
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.coupons c
      WHERE c.id = coupon_id
        AND public.has_business_access(c.business_id, 'manage_promotions', auth.uid())
    )
    OR user_id = auth.uid()
  );

CREATE POLICY "Admin or staff insert redemption"
  ON public.coupon_redemptions FOR INSERT WITH CHECK (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.coupons c
      WHERE c.id = coupon_id
        AND public.has_business_access(c.business_id, 'manage_promotions', auth.uid())
    )
  );

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_coupon_id ON public.coupon_redemptions(coupon_id);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_business_id ON public.coupon_redemptions(business_id);
