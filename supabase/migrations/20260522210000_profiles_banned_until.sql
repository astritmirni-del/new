-- Pezullim përdoruesish (sinkronizohet nga auth.banned_until përmes API admin)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS banned_until timestamptz;

CREATE INDEX IF NOT EXISTS idx_profiles_banned_until ON public.profiles(banned_until)
  WHERE banned_until IS NOT NULL;
