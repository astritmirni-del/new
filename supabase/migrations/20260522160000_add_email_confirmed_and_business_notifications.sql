-- 1. Add email_confirmed_at to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email_confirmed_at timestamptz;

-- 2. Sync existing email confirmations from auth.users
UPDATE public.profiles p
SET email_confirmed_at = u.email_confirmed_at
FROM auth.users u
WHERE p.id = u.id AND p.email_confirmed_at IS NULL AND u.email_confirmed_at IS NOT NULL;

-- 3. Business notification settings table
CREATE TABLE IF NOT EXISTS public.business_notification_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  notification_type text NOT NULL, -- 'booking_confirmation', 'booking_reminder', 'welcome_message'
  enabled boolean NOT NULL DEFAULT true,
  subject text,
  message text,
  channels text[] NOT NULL DEFAULT ARRAY['in_app']::text[], -- 'in_app', 'email', 'sms'
  send_to_client boolean NOT NULL DEFAULT true,
  send_to_owner boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(business_id, notification_type)
);

ALTER TABLE public.business_notification_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners view own settings"
  ON public.business_notification_settings FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Owners manage own settings"
  ON public.business_notification_settings FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

CREATE INDEX IF NOT EXISTS idx_business_notification_settings_business ON public.business_notification_settings(business_id);

-- 4. Booking notifications log (track what was sent)
CREATE TABLE IF NOT EXISTS public.booking_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  notification_type text NOT NULL,
  recipient_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel text NOT NULL DEFAULT 'in_app',
  subject text,
  message text,
  status text NOT NULL DEFAULT 'sent', -- 'pending', 'sent', 'failed'
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);

ALTER TABLE public.booking_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own notification log"
  ON public.booking_notifications FOR SELECT
  USING (
    auth.uid() = recipient_user_id
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.bookings b, public.businesses bus WHERE b.id = booking_id AND bus.id = b.business_id AND bus.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

CREATE INDEX IF NOT EXISTS idx_booking_notifications_booking ON public.booking_notifications(booking_id);
CREATE INDEX IF NOT EXISTS idx_booking_notifications_recipient ON public.booking_notifications(recipient_user_id);

-- 5. Seed default notification settings for existing businesses
INSERT INTO public.business_notification_settings (business_id, notification_type, enabled, subject, message, channels, send_to_client)
SELECT 
  b.id,
  'booking_confirmation',
  true,
  'Konfirmim Rezervimi',
  'Faleminderit {{client_name}}! Rezervimi yt te {{business_name}} për {{booking_date}} ora {{booking_time}} u konfirmua. Personel: {{staff_name}}',
  ARRAY['in_app']::text[],
  true
FROM public.businesses b
ON CONFLICT (business_id, notification_type) DO NOTHING;

INSERT INTO public.business_notification_settings (business_id, notification_type, enabled, subject, message, channels, send_to_client)
SELECT 
  b.id,
  'booking_reminder',
  true,
  'Kujtim Rezervimi',
  'Ky është kujtim i rezervimit yt te {{business_name}} sot {{booking_time}}. Vini përpara me kohë! 🕐',
  ARRAY['in_app']::text[],
  true
FROM public.businesses b
ON CONFLICT (business_id, notification_type) DO NOTHING;

INSERT INTO public.business_notification_settings (business_id, notification_type, enabled, subject, message, channels, send_to_client)
SELECT 
  b.id,
  'welcome_to_business',
  true,
  'Mirësevjen!',
  'Mirësevjen te {{business_name}}! 👋 Jemi të lumtur të jemi shërbimi yt. Shikoni reviews dhe shërbime të tjera.',
  ARRAY['in_app']::text[],
  true
FROM public.businesses b
ON CONFLICT (business_id, notification_type) DO NOTHING;

-- 6. Trigger function to create booking notification when booking is made
CREATE OR REPLACE FUNCTION public.create_booking_notification_on_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_name text;
  v_business_name text;
  v_staff_name text;
  v_message text;
  v_subject text;
  v_channels text[];
  v_settings RECORD;
BEGIN
  -- Only on new bookings that are approved or pending (not cancelled/rejected)
  IF TG_OP = 'INSERT' AND NEW.status IN ('pending', 'approved') THEN
    
    -- Get booking details
    SELECT p.full_name INTO v_client_name FROM public.profiles p WHERE p.id = NEW.user_id;
    SELECT b.name INTO v_business_name FROM public.businesses b WHERE b.id = NEW.business_id;
    v_staff_name := 'Stafi ynë';
    
    -- Get notification settings for this business
    SELECT * INTO v_settings
    FROM public.business_notification_settings
    WHERE business_id = NEW.business_id 
      AND notification_type = 'booking_confirmation'
      AND enabled = true
    LIMIT 1;
    
    IF FOUND THEN
      -- Replace variables in message
      v_message := v_settings.message;
      v_message := REPLACE(v_message, '{{client_name}}', v_client_name);
      v_message := REPLACE(v_message, '{{business_name}}', v_business_name);
      v_message := REPLACE(v_message, '{{booking_date}}', TO_CHAR(NEW.booking_date, 'DD.MM.YYYY'));
      v_message := REPLACE(v_message, '{{booking_time}}', NEW.booking_time::text);
      v_message := REPLACE(v_message, '{{staff_name}}', v_staff_name);
      
      v_subject := v_settings.subject;
      v_channels := v_settings.channels;
      
      -- Create notification for client
      IF v_settings.send_to_client THEN
        INSERT INTO public.booking_notifications (booking_id, notification_type, recipient_user_id, channel, subject, message, status)
        SELECT NEW.id, v_settings.notification_type, NEW.user_id, channel, v_subject, v_message, 'sent'
        FROM UNNEST(v_channels) AS channel;
        
        -- Also create in-app notification in notifications table
        IF 'in_app' = ANY(v_channels) THEN
          INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
          VALUES (
            NEW.user_id,
            'booking_confirmation',
            v_subject,
            v_message,
            '/book/' || NEW.id,
            jsonb_build_object('booking_id', NEW.id, 'business_id', NEW.business_id)
          );
        END IF;
      END IF;
      
      -- Notify owner if enabled
      IF v_settings.send_to_owner THEN
        INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
        SELECT 
          b.owner_id,
          'booking_received',
          'Rezervim i ri!',
          'Mora një rezervim te ' || v_business_name || ' për ' || TO_CHAR(NEW.booking_date, 'DD.MM.YYYY') || ' ora ' || NEW.booking_time::text,
          '/manage/' || NEW.business_id,
          jsonb_build_object('booking_id', NEW.id, 'business_id', NEW.business_id)
        FROM public.businesses b
        WHERE b.id = NEW.business_id;
      END IF;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop old trigger if exists
DROP TRIGGER IF EXISTS trg_create_booking_notification ON public.bookings;

-- Create new trigger
CREATE TRIGGER trg_create_booking_notification
  AFTER INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.create_booking_notification_on_booking();

-- 7. Update trigger when email_confirmed_at changes in auth.users
CREATE OR REPLACE FUNCTION public.sync_email_confirmed_to_profiles()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET email_confirmed_at = NEW.email_confirmed_at
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_email_confirmed ON auth.users;

CREATE TRIGGER trg_sync_email_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.email_confirmed_at IS DISTINCT FROM NEW.email_confirmed_at)
  EXECUTE FUNCTION public.sync_email_confirmed_to_profiles();
