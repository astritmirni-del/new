-- Notification preferences
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id uuid PRIMARY KEY,
  in_app_enabled boolean NOT NULL DEFAULT true,
  push_enabled boolean NOT NULL DEFAULT true,
  email_enabled boolean NOT NULL DEFAULT false,
  bookings boolean NOT NULL DEFAULT true,
  messages boolean NOT NULL DEFAULT true,
  reviews boolean NOT NULL DEFAULT true,
  loyalty boolean NOT NULL DEFAULT true,
  marketing boolean NOT NULL DEFAULT false,
  quiet_hours_start time,
  quiet_hours_end time,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own prefs"
ON public.notification_preferences
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER trg_notif_prefs_updated
BEFORE UPDATE ON public.notification_preferences
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Helper: should we notify this user for this category?
CREATE OR REPLACE FUNCTION public.should_notify(_user_id uuid, _category text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT
      CASE _category
        WHEN 'bookings' THEN bookings AND in_app_enabled
        WHEN 'messages' THEN messages AND in_app_enabled
        WHEN 'reviews' THEN reviews AND in_app_enabled
        WHEN 'loyalty' THEN loyalty AND in_app_enabled
        WHEN 'marketing' THEN marketing AND in_app_enabled
        ELSE in_app_enabled
      END
     FROM public.notification_preferences WHERE user_id = _user_id),
    true
  );
$$;

-- Booking notifications trigger
CREATE OR REPLACE FUNCTION public.notify_on_booking_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_business_name text;
  v_owner_id uuid;
  v_customer_name text;
BEGIN
  SELECT name, owner_id INTO v_business_name, v_owner_id
  FROM public.businesses WHERE id = NEW.business_id;

  SELECT COALESCE(full_name, 'Një klient') INTO v_customer_name
  FROM public.profiles WHERE id = NEW.user_id;

  IF TG_OP = 'INSERT' THEN
    -- Owner notification
    IF public.should_notify(v_owner_id, 'bookings') THEN
      INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
      VALUES (
        v_owner_id, 'booking_new',
        'Rezervim i ri',
        v_customer_name || ' rezervoi për ' || NEW.booking_date::text || ' në ' || NEW.booking_time::text,
        '/dashboard',
        jsonb_build_object('booking_id', NEW.id, 'business_id', NEW.business_id)
      );
    END IF;
    -- Customer confirmation
    IF public.should_notify(NEW.user_id, 'bookings') THEN
      INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
      VALUES (
        NEW.user_id, 'booking_created',
        'Rezervimi u dërgua',
        'Rezervimi yt te ' || COALESCE(v_business_name, 'biznesi') || ' po pret konfirmim.',
        '/bookings',
        jsonb_build_object('booking_id', NEW.id)
      );
    END IF;
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    IF public.should_notify(NEW.user_id, 'bookings') THEN
      INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
      VALUES (
        NEW.user_id,
        'booking_' || NEW.status::text,
        CASE NEW.status::text
          WHEN 'confirmed' THEN 'Rezervimi u konfirmua ✅'
          WHEN 'cancelled' THEN 'Rezervimi u anulua'
          WHEN 'completed' THEN 'Rezervimi u përfundua'
          WHEN 'no_show' THEN 'Rezervimi u shënua si "no-show"'
          ELSE 'Statusi i rezervimit u ndryshua'
        END,
        COALESCE(v_business_name, 'Biznesi') || ' • ' || NEW.booking_date::text || ' ' || NEW.booking_time::text,
        '/bookings',
        jsonb_build_object('booking_id', NEW.id, 'status', NEW.status)
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_booking_change ON public.bookings;
CREATE TRIGGER trg_notify_booking_change
AFTER INSERT OR UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.notify_on_booking_change();

-- Review notifications trigger
CREATE OR REPLACE FUNCTION public.notify_on_new_review()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id uuid;
  v_business_name text;
BEGIN
  SELECT owner_id, name INTO v_owner_id, v_business_name
  FROM public.businesses WHERE id = NEW.business_id;

  IF v_owner_id IS NOT NULL AND public.should_notify(v_owner_id, 'reviews') THEN
    INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
    VALUES (
      v_owner_id, 'review_new',
      'Vlerësim i ri ⭐ ' || NEW.rating::text,
      COALESCE(LEFT(NEW.comment, 100), 'Klienti la një vlerësim te ' || COALESCE(v_business_name, 'biznesi') || '.'),
      '/dashboard',
      jsonb_build_object('review_id', NEW.id, 'business_id', NEW.business_id, 'rating', NEW.rating)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_new_review ON public.reviews;
CREATE TRIGGER trg_notify_new_review
AFTER INSERT ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_review();