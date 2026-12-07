-- Quote conversations and private delivery metadata for Supabase Auth users.
-- Files stay in the Site's private R2 bucket; this database stores only object keys.
BEGIN;
CREATE TABLE public.growth_quote_assignments (
  quote_id uuid PRIMARY KEY REFERENCES public.quotes(id) ON DELETE CASCADE,
  specialist_id uuid NOT NULL REFERENCES public.profiles(user_id),
  assigned_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX growth_quote_assignments_specialist_idx ON public.growth_quote_assignments(specialist_id);
CREATE TABLE public.growth_quote_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(user_id),
  author_role text NOT NULL CHECK(author_role IN ('client','specialist')),
  body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX growth_quote_messages_thread_idx ON public.growth_quote_messages(quote_id,created_at);
CREATE TABLE public.growth_quote_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  specialist_id uuid NOT NULL REFERENCES public.profiles(user_id),
  title text NOT NULL CHECK(length(title) BETWEEN 3 AND 150),
  file_name text NOT NULL, object_key text NOT NULL UNIQUE,
  mime_type text NOT NULL, size_bytes bigint NOT NULL CHECK(size_bytes BETWEEN 1 AND 10000000),
  status text NOT NULL DEFAULT 'review' CHECK(status IN ('review','approved','revision')),
  created_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz
);
CREATE INDEX growth_quote_deliveries_thread_idx ON public.growth_quote_deliveries(quote_id,created_at);

ALTER TABLE public.growth_quote_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_quote_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_quote_deliveries ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT ON public.growth_quote_assignments TO authenticated;
GRANT SELECT,INSERT ON public.growth_quote_messages TO authenticated;
GRANT SELECT,INSERT ON public.growth_quote_deliveries TO authenticated;

-- SECURITY DEFINER avoids policy recursion while retaining the caller's auth.uid().
CREATE FUNCTION public.is_growth_quote_party(target uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS(SELECT 1 FROM public.quotes q WHERE q.id=target AND q.user_id=auth.uid())
      OR EXISTS(SELECT 1 FROM public.growth_quote_assignments a WHERE a.quote_id=target AND a.specialist_id=auth.uid())
      OR public.is_growth_admin()
$$;
REVOKE ALL ON FUNCTION public.is_growth_quote_party(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_growth_quote_party(uuid) TO authenticated;

CREATE POLICY growth_assignments_read ON public.growth_quote_assignments FOR SELECT TO authenticated
  USING(public.is_growth_quote_party(quote_id));
CREATE POLICY growth_messages_read ON public.growth_quote_messages FOR SELECT TO authenticated
  USING(public.is_growth_quote_party(quote_id));
CREATE POLICY growth_messages_write ON public.growth_quote_messages FOR INSERT TO authenticated
  WITH CHECK(author_id=auth.uid() AND
    ((author_role='client' AND EXISTS(SELECT 1 FROM public.quotes q WHERE q.id=quote_id AND q.user_id=auth.uid())) OR
     (author_role='specialist' AND EXISTS(SELECT 1 FROM public.growth_quote_assignments a WHERE a.quote_id=quote_id AND a.specialist_id=auth.uid()))));
CREATE POLICY growth_deliveries_read ON public.growth_quote_deliveries FOR SELECT TO authenticated
  USING(public.is_growth_quote_party(quote_id));
CREATE POLICY growth_deliveries_write ON public.growth_quote_deliveries FOR INSERT TO authenticated
  WITH CHECK(specialist_id=auth.uid() AND status='review' AND reviewed_at IS NULL AND
    EXISTS(SELECT 1 FROM public.growth_quote_assignments a WHERE a.quote_id=quote_id AND a.specialist_id=auth.uid()));

CREATE FUNCTION public.claim_growth_quote(target uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE owner_id uuid;
BEGIN
 IF NOT public.is_growth_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.quotes WHERE id=target) THEN RAISE EXCEPTION 'quote_not_found'; END IF;
 INSERT INTO public.growth_quote_assignments(quote_id,specialist_id) VALUES(target,auth.uid())
 ON CONFLICT (quote_id) DO NOTHING;
 SELECT specialist_id INTO owner_id FROM public.growth_quote_assignments WHERE quote_id=target;
 IF owner_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'already_assigned'; END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.claim_growth_quote(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_growth_quote(uuid) TO authenticated;

CREATE FUNCTION public.review_growth_delivery(target uuid,decision text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE delivery public.growth_quote_deliveries%ROWTYPE;
BEGIN
 IF decision NOT IN ('approved','revision') THEN RAISE EXCEPTION 'invalid_decision'; END IF;
 SELECT * INTO delivery FROM public.growth_quote_deliveries WHERE id=target FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.quotes q WHERE q.id=delivery.quote_id AND q.user_id=auth.uid())
 THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF delivery.status<>'review' THEN RAISE EXCEPTION 'already_reviewed'; END IF;
 UPDATE public.growth_quote_deliveries SET status=decision,reviewed_at=now() WHERE id=target;
 INSERT INTO public.audit_logs(actor_id,event,object_type,object_id)
 VALUES(auth.uid(),'delivery.'||decision,'delivery',target);
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.review_growth_delivery(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_growth_delivery(uuid,text) TO authenticated;
COMMIT;
