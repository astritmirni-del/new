-- Profile emails for admin (no service-role required on client)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;

CREATE OR REPLACE FUNCTION public.backfill_profile_emails()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles p
  SET email = u.email
  FROM auth.users u
  WHERE u.id = p.id AND (p.email IS NULL OR p.email IS DISTINCT FROM u.email);
END;
$$;

SELECT public.backfill_profile_emails();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO public
AS $function$
DECLARE
  v_account_type text;
BEGIN
  v_account_type := COALESCE(NEW.raw_user_meta_data->>'account_type', 'personal');
  IF v_account_type NOT IN ('personal', 'business') THEN
    v_account_type := 'personal';
  END IF;

  INSERT INTO public.profiles (id, full_name, phone, email, referral_code, account_type)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    NEW.email,
    public.generate_referral_code(),
    v_account_type
  );

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');

  IF v_account_type = 'business' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'business_owner')
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$function$;

-- message_history: platform staff + business owners (full access for ops panel)
DROP POLICY IF EXISTS "Users/admin view messages related to them" ON public.message_history;

CREATE POLICY "message_history_select"
  ON public.message_history FOR SELECT
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = message_history.business_id AND b.owner_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'moderator'::app_role)
  );

CREATE POLICY "message_history_insert"
  ON public.message_history FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = message_history.business_id AND b.owner_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'moderator'::app_role)
    OR auth.uid() = user_id
  );

CREATE POLICY "message_history_update"
  ON public.message_history FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = message_history.business_id AND b.owner_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'moderator'::app_role)
    OR auth.uid() = user_id
  );

CREATE POLICY "message_history_delete"
  ON public.message_history FOR DELETE
  USING (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'moderator'::app_role)
    OR EXISTS (
      SELECT 1 FROM public.businesses b
      WHERE b.id = message_history.business_id AND b.owner_id = auth.uid()
    )
  );

-- Platform staff can send messages in any conversation
DROP POLICY IF EXISTS "Platform staff send messages" ON public.messages;
CREATE POLICY "Platform staff send messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND (
      EXISTS (
        SELECT 1 FROM public.conversations c
        WHERE c.id = conversation_id
          AND (
            c.customer_id = auth.uid()
            OR EXISTS (
              SELECT 1 FROM public.businesses b
              WHERE b.id = c.business_id AND b.owner_id = auth.uid()
            )
          )
      )
      OR public.has_role(auth.uid(), 'admin'::app_role)
      OR public.has_role(auth.uid(), 'moderator'::app_role)
    )
  );
