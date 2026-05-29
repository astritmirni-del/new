-- Kontroll në regjistrim: a ekziston email-i tashmë?
CREATE OR REPLACE FUNCTION public.auth_email_exists(_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE email IS NOT NULL AND lower(email) = lower(trim(_email))
  );
$$;

REVOKE ALL ON FUNCTION public.auth_email_exists(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auth_email_exists(text) TO anon, authenticated;
