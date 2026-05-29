
-- Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  link text,
  metadata jsonb DEFAULT '{}'::jsonb,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Admins delete notifications"
  ON public.notifications FOR DELETE
  USING (public.has_role(auth.uid(), 'admin') OR auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Trigger: notify all admins/moderators when a new pending business is created
CREATE OR REPLACE FUNCTION public.notify_admins_new_business()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'pending' THEN
    INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
    SELECT
      ur.user_id,
      'business_pending',
      'Aplikim i ri biznesi',
      'Biznesi "' || NEW.name || '" (' || NEW.category || ' · ' || NEW.city || ') po pret aprovim.',
      '/admin',
      jsonb_build_object('business_id', NEW.id, 'owner_id', NEW.owner_id)
    FROM public.user_roles ur
    WHERE ur.role IN ('admin', 'moderator');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_admins_new_business ON public.businesses;
CREATE TRIGGER trg_notify_admins_new_business
  AFTER INSERT ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.notify_admins_new_business();
