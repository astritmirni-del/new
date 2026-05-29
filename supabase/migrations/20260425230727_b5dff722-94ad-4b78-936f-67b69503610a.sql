-- Realtime
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.bookings REPLICA IDENTITY FULL;
ALTER TABLE public.business_audit_log REPLICA IDENTITY FULL;

DO $$
BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.messages; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.business_audit_log; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

-- Audit trigger for businesses status changes
CREATE OR REPLACE FUNCTION public.log_business_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.business_audit_log (business_id, actor_id, action, new_status, reason)
    VALUES (
      NEW.id,
      COALESCE(auth.uid(), NEW.owner_id),
      'status_change',
      NEW.status::text,
      NEW.rejection_reason
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_business_status ON public.businesses;
CREATE TRIGGER trg_log_business_status
AFTER UPDATE ON public.businesses
FOR EACH ROW EXECUTE FUNCTION public.log_business_status_change();

-- Banners table
CREATE TABLE IF NOT EXISTS public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  image_url text,
  link text,
  is_active boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0,
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Banners public read"
ON public.banners FOR SELECT
USING (is_active = true OR has_role(auth.uid(),'admin'));

CREATE POLICY "Admins manage banners"
ON public.banners FOR ALL
USING (has_role(auth.uid(),'admin'))
WITH CHECK (has_role(auth.uid(),'admin'));

CREATE TRIGGER trg_banners_updated
BEFORE UPDATE ON public.banners
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Categories
CREATE TABLE IF NOT EXISTS public.app_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_sq text NOT NULL,
  name_en text NOT NULL,
  name_mk text NOT NULL,
  icon text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Categories public read"
ON public.app_categories FOR SELECT USING (true);

CREATE POLICY "Admins manage categories"
ON public.app_categories FOR ALL
USING (has_role(auth.uid(),'admin'))
WITH CHECK (has_role(auth.uid(),'admin'));

INSERT INTO public.app_categories (slug, name_sq, name_en, name_mk, icon, sort_order) VALUES
  ('barber','Berber','Barber','Берберница','scissors',1),
  ('beauty','Sallon Bukurie','Beauty Salon','Салон за убавина','sparkles',2),
  ('spa','Spa','Spa','Спа','flower',3),
  ('gym','Palestër','Gym','Теретана','dumbbell',4),
  ('clinic','Klinikë','Clinic','Клиника','stethoscope',5),
  ('restaurant','Restorant','Restaurant','Ресторан','utensils',6),
  ('cafe','Kafene','Cafe','Кафуле','coffee',7),
  ('automotive','Servis Auto','Auto Service','Авто сервис','car',8)
ON CONFLICT (slug) DO NOTHING;