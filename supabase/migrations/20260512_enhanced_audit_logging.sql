-- Enhanced Audit Log for comprehensive activity tracking
-- Tracks: reservations, cancellations, messages, profile changes, etc.

CREATE TABLE IF NOT EXISTS public.activity_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Who did the action
  actor_id uuid NOT NULL,
  actor_type text NOT NULL, -- 'admin', 'business_owner', 'user', 'system'
  
  -- What entity was affected
  entity_type text NOT NULL, -- 'business', 'booking', 'user', 'message', etc.
  entity_id uuid NOT NULL,
  related_business_id uuid, -- For non-business entities, link back to business
  
  -- What happened
  action text NOT NULL, -- 'created', 'updated', 'cancelled', 'draft', 'message_sent', etc.
  
  -- Details
  old_values jsonb,
  new_values jsonb,
  changes_description text, -- Human-readable summary
  reason text, -- Why the action was taken
  
  -- Context
  ip_address inet,
  user_agent text,
  metadata jsonb DEFAULT '{}'::jsonb,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  
  CONSTRAINT valid_actor_type CHECK (actor_type IN ('admin', 'business_owner', 'business_staff', 'user', 'system')),
  CONSTRAINT valid_entity_type CHECK (entity_type IN ('business', 'booking', 'user', 'message', 'service', 'product', 'review', 'profile'))
);

ALTER TABLE public.activity_audit_log ENABLE ROW LEVEL SECURITY;

-- Admins can view all audit logs
CREATE POLICY "Admins view all audit logs"
  ON public.activity_audit_log FOR SELECT
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

-- Business owners can view their own business audit logs
CREATE POLICY "Owners view own business audit logs"
  ON public.activity_audit_log FOR SELECT
  USING (
    related_business_id IS NOT NULL AND
    EXISTS (
      SELECT 1 FROM public.businesses b 
      WHERE b.id = activity_audit_log.related_business_id 
      AND b.owner_id = auth.uid()
    )
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_audit_actor ON public.activity_audit_log(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON public.activity_audit_log(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_business ON public.activity_audit_log(related_business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action ON public.activity_audit_log(action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.activity_audit_log(created_at DESC);

-- Message history table (for comprehensive communication tracking)
CREATE TABLE IF NOT EXISTS public.message_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Message content
  message_type text NOT NULL, -- 'email', 'sms', 'in_app', 'system'
  subject text,
  body text NOT NULL,
  
  -- Recipient info
  recipient_email text,
  recipient_phone text,
  recipient_id uuid,
  
  -- Metadata
  related_booking_id uuid,
  is_from_business boolean NOT NULL,
  read_at timestamptz,
  
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.message_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users/admin view messages related to them"
  ON public.message_history FOR SELECT
  USING (
    auth.uid() = user_id 
    OR EXISTS (
      SELECT 1 FROM public.businesses b 
      WHERE b.id = message_history.business_id AND b.owner_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE INDEX IF NOT EXISTS idx_messages_business ON public.message_history(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_user ON public.message_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_booking ON public.message_history(related_booking_id);

-- Function to log activities automatically
CREATE OR REPLACE FUNCTION public.log_activity(
  p_actor_id uuid,
  p_actor_type text,
  p_entity_type text,
  p_entity_id uuid,
  p_related_business_id uuid DEFAULT NULL,
  p_action text DEFAULT 'updated',
  p_old_values jsonb DEFAULT NULL,
  p_new_values jsonb DEFAULT NULL,
  p_changes_description text DEFAULT NULL,
  p_reason text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_log_id uuid;
BEGIN
  INSERT INTO public.activity_audit_log (
    actor_id, actor_type, entity_type, entity_id, related_business_id,
    action, old_values, new_values, changes_description, reason, metadata
  ) VALUES (
    p_actor_id, p_actor_type, p_entity_type, p_entity_id, p_related_business_id,
    p_action, p_old_values, p_new_values, p_changes_description, p_reason, p_metadata
  )
  RETURNING id INTO v_log_id;
  
  RETURN v_log_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.log_activity TO authenticated;
