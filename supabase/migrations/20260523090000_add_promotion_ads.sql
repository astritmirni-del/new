-- Promotion ads for businesses
CREATE TABLE IF NOT EXISTS public.promotion_ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  image_url text,
  link text,
  platform text NOT NULL DEFAULT 'generic',
  is_active boolean NOT NULL DEFAULT true,
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.promotion_ads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin manage promotion ads"
  ON public.promotion_ads FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users view active promotion ads"
  ON public.promotion_ads FOR SELECT
  USING (
    is_active = true
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at >= now())
  );

CREATE INDEX IF NOT EXISTS idx_promotion_ads_business_id ON public.promotion_ads(business_id);
CREATE INDEX IF NOT EXISTS idx_promotion_ads_is_active ON public.promotion_ads(is_active);

-- Promotion follows tracking
CREATE TABLE IF NOT EXISTS public.promotion_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promotion_ad_id uuid NOT NULL REFERENCES public.promotion_ads(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  platform text NOT NULL,
  followed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(promotion_ad_id, user_id)
);

ALTER TABLE public.promotion_follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users insert own follows"
  ON public.promotion_follows FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users view own follows"
  ON public.promotion_follows FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admin view all follows"
  ON public.promotion_follows FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX IF NOT EXISTS idx_promotion_follows_ad_id ON public.promotion_follows(promotion_ad_id);
CREATE INDEX IF NOT EXISTS idx_promotion_follows_user_id ON public.promotion_follows(user_id);
