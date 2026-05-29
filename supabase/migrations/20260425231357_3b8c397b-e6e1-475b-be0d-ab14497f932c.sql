-- BRANCHES
CREATE TABLE IF NOT EXISTS public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  name text NOT NULL,
  address text,
  city text,
  phone text,
  lat double precision,
  lng double precision,
  opening_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_main boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Branches public read"
ON public.branches FOR SELECT
USING (is_active = true OR EXISTS (SELECT 1 FROM businesses b WHERE b.id = branches.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'));

CREATE POLICY "Owners manage branches"
ON public.branches FOR ALL
USING (EXISTS (SELECT 1 FROM businesses b WHERE b.id = branches.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM businesses b WHERE b.id = branches.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'));

CREATE TRIGGER trg_branches_updated BEFORE UPDATE ON public.branches FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE INDEX IF NOT EXISTS idx_branches_business ON public.branches(business_id);

-- STAFF
CREATE TABLE IF NOT EXISTS public.staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  branch_id uuid,
  user_id uuid,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'staff',
  bio text,
  avatar_url text,
  phone text,
  email text,
  working_hours jsonb NOT NULL DEFAULT '{"mon":{"open":"09:00","close":"18:00","closed":false},"tue":{"open":"09:00","close":"18:00","closed":false},"wed":{"open":"09:00","close":"18:00","closed":false},"thu":{"open":"09:00","close":"18:00","closed":false},"fri":{"open":"09:00","close":"18:00","closed":false},"sat":{"open":"10:00","close":"16:00","closed":false},"sun":{"open":"00:00","close":"00:00","closed":true}}'::jsonb,
  rating numeric NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff public read"
ON public.staff FOR SELECT
USING (is_active = true OR EXISTS (SELECT 1 FROM businesses b WHERE b.id = staff.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'));

CREATE POLICY "Owners manage staff"
ON public.staff FOR ALL
USING (EXISTS (SELECT 1 FROM businesses b WHERE b.id = staff.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM businesses b WHERE b.id = staff.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'));

CREATE TRIGGER trg_staff_updated BEFORE UPDATE ON public.staff FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE INDEX IF NOT EXISTS idx_staff_business ON public.staff(business_id);
CREATE INDEX IF NOT EXISTS idx_staff_branch ON public.staff(branch_id);

-- SERVICE_STAFF mapping
CREATE TABLE IF NOT EXISTS public.service_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid NOT NULL,
  staff_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(service_id, staff_id)
);
ALTER TABLE public.service_staff ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service-staff public read"
ON public.service_staff FOR SELECT USING (true);

CREATE POLICY "Owners manage service-staff"
ON public.service_staff FOR ALL
USING (EXISTS (SELECT 1 FROM services s JOIN businesses b ON b.id = s.business_id WHERE s.id = service_staff.service_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM services s JOIN businesses b ON b.id = s.business_id WHERE s.id = service_staff.service_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'));

-- HOLIDAYS
CREATE TABLE IF NOT EXISTS public.business_holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  branch_id uuid,
  staff_id uuid,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.business_holidays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Holidays public read"
ON public.business_holidays FOR SELECT USING (true);

CREATE POLICY "Owners manage holidays"
ON public.business_holidays FOR ALL
USING (EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_holidays.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM businesses b WHERE b.id = business_holidays.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'));

CREATE INDEX IF NOT EXISTS idx_holidays_business ON public.business_holidays(business_id);
CREATE INDEX IF NOT EXISTS idx_holidays_dates ON public.business_holidays(starts_on, ends_on);

-- BOOKINGS: link to branch & staff
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS branch_id uuid;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS staff_id uuid;
CREATE INDEX IF NOT EXISTS idx_bookings_staff ON public.bookings(staff_id);
CREATE INDEX IF NOT EXISTS idx_bookings_branch ON public.bookings(branch_id);

-- WAITLIST
CREATE TABLE IF NOT EXISTS public.waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  business_id uuid NOT NULL,
  service_id uuid,
  staff_id uuid,
  preferred_date date NOT NULL,
  preferred_time_from time,
  preferred_time_to time,
  notes text,
  status text NOT NULL DEFAULT 'waiting', -- waiting | notified | booked | cancelled
  notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own waitlist or owners see theirs"
ON public.waitlist FOR SELECT
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM businesses b WHERE b.id = waitlist.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'));

CREATE POLICY "Users join waitlist"
ON public.waitlist FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users or owners update waitlist"
ON public.waitlist FOR UPDATE
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM businesses b WHERE b.id = waitlist.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'));

CREATE POLICY "Users or owners delete waitlist"
ON public.waitlist FOR DELETE
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM businesses b WHERE b.id = waitlist.business_id AND b.owner_id = auth.uid()) OR has_role(auth.uid(),'admin'));

CREATE INDEX IF NOT EXISTS idx_waitlist_business ON public.waitlist(business_id);
CREATE INDEX IF NOT EXISTS idx_waitlist_user ON public.waitlist(user_id);

-- Realtime
ALTER TABLE public.waitlist REPLICA IDENTITY FULL;
DO $$ BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.waitlist; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.staff; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

-- Notification trigger when waitlist status becomes 'notified'
CREATE OR REPLACE FUNCTION public.notify_waitlist_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE biz_name text;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status = 'notified' AND OLD.status <> 'notified' THEN
    SELECT name INTO biz_name FROM businesses WHERE id = NEW.business_id;
    INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
    VALUES (
      NEW.user_id,
      'waitlist_open',
      'Slot i lirë!',
      COALESCE(biz_name, 'Biznesi') || ' ka një slot të lirë për ' || NEW.preferred_date::text || '. Rezervo tani!',
      '/business/' || NEW.business_id,
      jsonb_build_object('waitlist_id', NEW.id, 'business_id', NEW.business_id)
    );
    NEW.notified_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_waitlist_notify ON public.waitlist;
CREATE TRIGGER trg_waitlist_notify
BEFORE UPDATE ON public.waitlist
FOR EACH ROW EXECUTE FUNCTION public.notify_waitlist_user();