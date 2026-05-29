
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS rejection_reason text;

CREATE TABLE IF NOT EXISTS public.business_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  action text NOT NULL,
  new_status text,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.business_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins/mods view audit log"
  ON public.business_audit_log FOR SELECT
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

CREATE POLICY "Admins/mods insert audit log"
  ON public.business_audit_log FOR INSERT
  WITH CHECK (
    auth.uid() = actor_id
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'))
  );

CREATE INDEX IF NOT EXISTS idx_audit_business ON public.business_audit_log(business_id, created_at DESC);
