-- Çmimi i shërbimit opsional (NULL = pa çmim fiks / sipas marrëveshjes)
ALTER TABLE public.services ALTER COLUMN price DROP NOT NULL;
ALTER TABLE public.services ALTER COLUMN price DROP DEFAULT;

-- Siguro kolonën email_confirmed_at nëse migrimi i mëparshëm nuk është ekzekutuar
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email_confirmed_at timestamptz;

UPDATE public.profiles p
SET email_confirmed_at = u.email_confirmed_at
FROM auth.users u
WHERE p.id = u.id AND p.email_confirmed_at IS NULL AND u.email_confirmed_at IS NOT NULL;
