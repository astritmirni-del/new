
-- 1. Account type on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_type text NOT NULL DEFAULT 'personal'
    CHECK (account_type IN ('personal','business'));

-- 2. Per-business commission override
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS commission_percent numeric;

-- 3. Business team members (delegated access)
CREATE TABLE IF NOT EXISTS public.business_team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'staff' CHECK (role IN ('manager','staff','viewer')),
  permissions jsonb NOT NULL DEFAULT '{
    "manage_bookings": true,
    "manage_services": false,
    "manage_staff": false,
    "manage_reviews": false,
    "manage_promotions": false,
    "view_analytics": false,
    "manage_settings": false
  }'::jsonb,
  invited_by uuid,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('pending','active','revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, user_id)
);
ALTER TABLE public.business_team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage team" ON public.business_team_members
  FOR ALL USING (
    EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  );
CREATE POLICY "Members view own team membership" ON public.business_team_members
  FOR SELECT USING (auth.uid() = user_id);

-- Helper function for team-based permission checks (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_business_access(_user_id uuid, _business_id uuid, _permission text DEFAULT NULL)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM businesses WHERE id = _business_id AND owner_id = _user_id
  ) OR EXISTS (
    SELECT 1 FROM business_team_members
    WHERE business_id = _business_id
      AND user_id = _user_id
      AND status = 'active'
      AND (_permission IS NULL OR (permissions->>_permission)::boolean = true)
  );
$$;

-- 4. Cities & zones
CREATE TABLE IF NOT EXISTS public.cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  country text NOT NULL DEFAULT 'AL',
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cities public read" ON public.cities FOR SELECT USING (true);
CREATE POLICY "Admins manage cities" ON public.cities FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

CREATE TABLE IF NOT EXISTS public.zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES public.cities(id) ON DELETE CASCADE,
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (city_id, name)
);
ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Zones public read" ON public.zones FOR SELECT USING (true);
CREATE POLICY "Admins manage zones" ON public.zones FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

-- 5. Subscription plans
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  price_monthly numeric NOT NULL DEFAULT 0,
  price_yearly numeric NOT NULL DEFAULT 0,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Plans public read" ON public.subscription_plans FOR SELECT USING (is_active OR has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins manage plans" ON public.subscription_plans FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

CREATE TABLE IF NOT EXISTS public.business_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  plan_id uuid NOT NULL REFERENCES public.subscription_plans(id),
  cycle text NOT NULL DEFAULT 'monthly' CHECK (cycle IN ('monthly','yearly')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('trial','active','past_due','cancelled','expired')),
  current_period_start timestamptz NOT NULL DEFAULT now(),
  current_period_end timestamptz NOT NULL DEFAULT now() + interval '30 days',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.business_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners view own subs" ON public.business_subscriptions FOR SELECT
  USING (EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
         OR has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins manage subs" ON public.business_subscriptions FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

-- 6. Wallets
CREATE TABLE IF NOT EXISTS public.wallets (
  user_id uuid PRIMARY KEY,
  balance numeric NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'EUR',
  is_frozen boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own wallet" ON public.wallets FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins manage wallets" ON public.wallets FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  type text NOT NULL CHECK (type IN ('credit','debit','refund','reward','payout','adjustment')),
  description text,
  reference_id uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own wallet tx" ON public.wallet_transactions FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(),'admin'::app_role));
CREATE POLICY "Admins insert wallet tx" ON public.wallet_transactions FOR INSERT
  WITH CHECK (has_role(auth.uid(),'admin'::app_role));

-- 7. Broadcasts
CREATE TABLE IF NOT EXISTS public.broadcasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  audience text NOT NULL DEFAULT 'all' CHECK (audience IN ('all','customers','business_owners','vip','city')),
  city text,
  scheduled_at timestamptz,
  sent_at timestamptz,
  recipient_count int NOT NULL DEFAULT 0,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.broadcasts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage broadcasts" ON public.broadcasts FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

-- 8. Fraud flags
CREATE TABLE IF NOT EXISTS public.fraud_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_type text NOT NULL CHECK (subject_type IN ('user','business','booking','review')),
  subject_id uuid NOT NULL,
  reason text NOT NULL,
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','resolved','dismissed')),
  notes text,
  flagged_by uuid,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fraud_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage fraud flags" ON public.fraud_flags FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'moderator'::app_role))
  WITH CHECK (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'moderator'::app_role));

-- 9. App versions (force update)
CREATE TABLE IF NOT EXISTS public.app_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL CHECK (platform IN ('web','ios','android','pwa')),
  min_version text NOT NULL,
  latest_version text NOT NULL,
  force_update boolean NOT NULL DEFAULT false,
  release_notes text,
  released_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (platform)
);
ALTER TABLE public.app_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Versions public read" ON public.app_versions FOR SELECT USING (true);
CREATE POLICY "Admins manage versions" ON public.app_versions FOR ALL
  USING (has_role(auth.uid(),'admin'::app_role)) WITH CHECK (has_role(auth.uid(),'admin'::app_role));

-- 10. Bug reports
CREATE TABLE IF NOT EXISTS public.bug_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  title text NOT NULL,
  description text NOT NULL,
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','triaged','in_progress','fixed','wont_fix')),
  url text,
  user_agent text,
  screenshot_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.bug_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users create bug reports" ON public.bug_reports FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Users view own bug reports" ON public.bug_reports FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'moderator'::app_role));
CREATE POLICY "Admins manage bug reports" ON public.bug_reports FOR UPDATE
  USING (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'moderator'::app_role));

-- 11. Update handle_new_user to honor account_type from signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_account_type text;
BEGIN
  v_account_type := COALESCE(NEW.raw_user_meta_data->>'account_type', 'personal');
  IF v_account_type NOT IN ('personal','business') THEN
    v_account_type := 'personal';
  END IF;

  INSERT INTO public.profiles (id, full_name, phone, referral_code, account_type)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    public.generate_referral_code(),
    v_account_type
  );

  -- Always grant base 'user' role
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');

  -- Business signups also get 'business_owner' role
  IF v_account_type = 'business' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'business_owner')
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$function$;

-- Ensure trigger exists on auth.users for handle_new_user
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Seed a few default subscription plans
INSERT INTO public.subscription_plans (slug, name, description, price_monthly, price_yearly, features, sort_order)
VALUES
  ('starter','Starter','Për biznese të vogla që fillojnë në UPIO', 0, 0,
    '["100 rezervime/muaj","Profil bazë","Mbështetje email"]'::jsonb, 1),
  ('pro','Pro','Më shumë vizibilitet dhe mjete marketingu', 29, 290,
    '["Rezervime të pakufizuara","Profil i avancuar","Promocione","Statistika"]'::jsonb, 2),
  ('elite','Elite','VIP placement + mbështetje prioritare', 79, 790,
    '["Featured listing","VIP badge","Mbështetje prioritare","API access"]'::jsonb, 3)
ON CONFLICT (slug) DO NOTHING;

-- Seed default app version
INSERT INTO public.app_versions (platform, min_version, latest_version, force_update, release_notes)
VALUES ('web','1.0.0','1.0.0',false,'Versioni fillestar')
ON CONFLICT (platform) DO NOTHING;
