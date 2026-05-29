-- Blocked times table (manual reservations)
CREATE TABLE IF NOT EXISTS public.blocked_times (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  reason text NOT NULL DEFAULT 'Rezervim manual',
  notes text,
  is_break boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.blocked_times ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business owners manage own blocked times"
  ON public.blocked_times FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

CREATE INDEX IF NOT EXISTS idx_blocked_times_business ON public.blocked_times(business_id);
CREATE INDEX IF NOT EXISTS idx_blocked_times_period ON public.blocked_times(business_id, start_time, end_time);

-- Add validation trigger to prevent overlapping bookings
CREATE OR REPLACE FUNCTION public.check_booking_conflicts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conflict_count integer;
  v_booking_start timestamptz;
  v_booking_end timestamptz;
BEGIN
  -- Convert booking_date + booking_time to timestamptz
  v_booking_start := (NEW.booking_date || ' ' || NEW.booking_time)::timestamp AT TIME ZONE 'UTC';
  v_booking_end := v_booking_start + INTERVAL '30 minutes'; -- default duration
  
  -- Check for overlaps with blocked_times
  SELECT COUNT(*) INTO v_conflict_count
  FROM public.blocked_times
  WHERE business_id = NEW.business_id
    AND start_time <= v_booking_end
    AND end_time > v_booking_start
    AND NEW.status NOT IN ('cancelled', 'rejected', 'no_show', 'rescheduled');
  
  IF v_conflict_count > 0 THEN
    RAISE EXCEPTION 'Periudha e zene - kjo ore eshte bllokuar';
  END IF;
  
  -- Check for overlaps with other confirmed bookings
  SELECT COUNT(*) INTO v_conflict_count
  FROM public.bookings b
  WHERE b.business_id = NEW.business_id
    AND b.id != NEW.id
    AND b.status IN ('pending', 'approved')
    AND (b.booking_date || ' ' || b.booking_time)::timestamp AT TIME ZONE 'UTC' <= v_booking_end
    AND (b.booking_date || ' ' || b.booking_time)::timestamp AT TIME ZONE 'UTC' > v_booking_start;
  
  IF v_conflict_count > 0 THEN
    RAISE EXCEPTION 'Nje rezervim tjeter ekziston ne ate kohe';
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_check_booking_conflicts ON public.bookings;

CREATE TRIGGER trg_check_booking_conflicts
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.check_booking_conflicts();
