-- Add new roles to enum (if not present)
DO $$ BEGIN
  ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'vip_user';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'business_staff';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Helper: has any of given roles
CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _roles app_role[])
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = ANY(_roles)
  );
$$;

-- Helper: is staff of any business or specific one
CREATE OR REPLACE FUNCTION public.is_staff_of_business(_user_id uuid, _business_id uuid DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_team_members
    WHERE user_id = _user_id
      AND status = 'active'
      AND (_business_id IS NULL OR business_id = _business_id)
  );
$$;