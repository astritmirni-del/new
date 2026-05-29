-- 1) Add username column on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username text;

-- Unique case-insensitive index (allows nulls)
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_idx
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL;

-- Format check via trigger (CHECK constraints can't easily handle case-insensitive unique)
CREATE OR REPLACE FUNCTION public.validate_username()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.username IS NOT NULL THEN
    IF length(NEW.username) < 3 OR length(NEW.username) > 24 THEN
      RAISE EXCEPTION 'Username must be 3-24 characters';
    END IF;
    IF NEW.username !~ '^[A-Za-z0-9_]+$' THEN
      RAISE EXCEPTION 'Username may only contain letters, numbers and _';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_validate_username ON public.profiles;
CREATE TRIGGER profiles_validate_username
  BEFORE INSERT OR UPDATE OF username ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.validate_username();

-- 2) RPC: resolve a username to its email so login forms can accept either.
-- Returns NULL if not found. SECURITY DEFINER so it can read auth.users.
CREATE OR REPLACE FUNCTION public.email_for_username(_username text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.email
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE lower(p.username) = lower(_username)
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.email_for_username(text) TO anon, authenticated;