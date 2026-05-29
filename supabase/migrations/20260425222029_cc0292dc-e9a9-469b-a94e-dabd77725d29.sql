
-- Conversations
CREATE TABLE public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(business_id, customer_id)
);
CREATE INDEX idx_conversations_customer ON public.conversations(customer_id);
CREATE INDEX idx_conversations_business ON public.conversations(business_id);

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants view conversations"
ON public.conversations FOR SELECT
USING (
  auth.uid() = customer_id
  OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin')
  OR has_role(auth.uid(), 'moderator')
);

CREATE POLICY "Customers create conversations"
ON public.conversations FOR INSERT
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Participants update conversations"
ON public.conversations FOR UPDATE
USING (
  auth.uid() = customer_id
  OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.owner_id = auth.uid())
);

-- Messages
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_messages_conv ON public.messages(conversation_id, created_at);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants view messages"
ON public.messages FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id
      AND (c.customer_id = auth.uid()
           OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = c.business_id AND b.owner_id = auth.uid())
           OR has_role(auth.uid(), 'admin')
           OR has_role(auth.uid(), 'moderator'))
  )
);

CREATE POLICY "Participants send messages"
ON public.messages FOR INSERT
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id
      AND (c.customer_id = auth.uid()
           OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = c.business_id AND b.owner_id = auth.uid()))
  )
);

CREATE POLICY "Recipients mark read"
ON public.messages FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id
      AND (c.customer_id = auth.uid()
           OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = c.business_id AND b.owner_id = auth.uid()))
  )
);

-- Trigger: update last_message_at on new message
CREATE OR REPLACE FUNCTION public.bump_conversation_last_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.conversations SET last_message_at = NEW.created_at WHERE id = NEW.conversation_id;
  -- Notify the other participant
  INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
  SELECT
    CASE WHEN c.customer_id = NEW.sender_id THEN b.owner_id ELSE c.customer_id END,
    'message_new',
    'Mesazh i ri',
    LEFT(NEW.content, 120),
    '/inbox',
    jsonb_build_object('conversation_id', NEW.conversation_id)
  FROM public.conversations c
  JOIN public.businesses b ON b.id = c.business_id
  WHERE c.id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_bump_conversation
AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.bump_conversation_last_message();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;

-- Storage bucket për cover të biznesit
INSERT INTO storage.buckets (id, name, public) VALUES ('business-covers', 'business-covers', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read business covers"
ON storage.objects FOR SELECT
USING (bucket_id = 'business-covers');

CREATE POLICY "Owners upload covers"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'business-covers'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Owners update covers"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'business-covers'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Owners delete covers"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'business-covers'
  AND (auth.uid()::text = (storage.foldername(name))[1] OR has_role(auth.uid(), 'admin'))
);
