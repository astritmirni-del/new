-- Global platform settings (singleton row pattern)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Settings public read"
  ON public.platform_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins manage settings"
  ON public.platform_settings FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Notification / email templates
CREATE TABLE IF NOT EXISTS public.notification_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  channel text NOT NULL DEFAULT 'in_app',
  subject text,
  body text NOT NULL,
  variables jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid
);

ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Templates admin read"
  ON public.notification_templates FOR SELECT
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'moderator'));

CREATE POLICY "Templates admin manage"
  ON public.notification_templates FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed defaults
INSERT INTO public.platform_settings (key, value, description) VALUES
  ('maintenance', '{"enabled": false, "message": "Po bëjmë mirëmbajtje, kthehu pas pak."}'::jsonb, 'Maintenance mode'),
  ('commission', '{"rate": 10}'::jsonb, 'Komisioni i platformës (%)'),
  ('booking_rules', '{"max_advance_days": 60, "min_lead_hours": 1, "allow_same_day": true}'::jsonb, 'Rregullat e rezervimit'),
  ('seo', '{"title": "UPIO — Rezervo në sekonda", "description": "Platforma më e shpejtë për rezervime në Shqipëri", "keywords": "rezervim,sallon,frizer,spa"}'::jsonb, 'SEO meta tags global'),
  ('contact', '{"support_email": "support@upio.al", "phone": "+355 69 000 0000", "address": "Tiranë, Shqipëri"}'::jsonb, 'Kontakti i platformës')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.notification_templates (slug, name, channel, subject, body, variables) VALUES
  ('booking_confirmed', 'Konfirmim rezervimi', 'in_app', 'Rezervimi u konfirmua ✅', 'Rezervimi yt te {{business}} për {{date}} ora {{time}} u konfirmua.', '["business","date","time"]'::jsonb),
  ('booking_cancelled', 'Anulim rezervimi', 'in_app', 'Rezervimi u anulua', 'Rezervimi yt te {{business}} u anulua. Arsyeja: {{reason}}', '["business","reason"]'::jsonb),
  ('welcome', 'Mirëseardhje', 'in_app', 'Mirësevjen në UPIO! 👋', 'Faleminderit {{name}} që zgjodhe UPIO. Eksploro bizneset rreth teje.', '["name"]'::jsonb),
  ('vip_granted', 'Përshëndetje VIP', 'in_app', 'Tani je VIP ⭐', 'Urime {{name}}! Tani ke statusin VIP me përfitime ekskluzive.', '["name"]'::jsonb)
ON CONFLICT (slug) DO NOTHING;