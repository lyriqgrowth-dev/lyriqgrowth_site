-- Lyriq Growth Platform: Supabase PostgreSQL migration 001.
-- Apply with an administrator connection. All customer records use RLS.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'client' CHECK (role IN ('client','admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE FUNCTION public.create_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.profiles(user_id,full_name) VALUES (NEW.id,coalesce(NEW.raw_user_meta_data->>'full_name','')) ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS after_user_created_growth ON auth.users;
CREATE TRIGGER after_user_created_growth AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_profile();
CREATE OR REPLACE FUNCTION public.is_growth_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.profiles WHERE user_id=auth.uid() AND role='admin')
$$;
REVOKE ALL ON FUNCTION public.is_growth_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_growth_admin() TO authenticated;
CREATE TABLE public.organizations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, segment text,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.organization_members (
 organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
 role text NOT NULL DEFAULT 'member' CHECK(role IN ('owner','manager','member')),
 PRIMARY KEY(organization_id,user_id)
);
CREATE OR REPLACE FUNCTION public.member_of_growth_org(target uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.organization_members WHERE organization_id=target AND user_id=auth.uid())
$$;
REVOKE ALL ON FUNCTION public.member_of_growth_org(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.member_of_growth_org(uuid) TO authenticated;
CREATE TABLE public.roles (id text PRIMARY KEY, description text);
CREATE TABLE public.permissions (id text PRIMARY KEY, description text);
CREATE TABLE public.role_permissions (role_id text REFERENCES public.roles(id), permission_id text REFERENCES public.permissions(id), PRIMARY KEY(role_id,permission_id));
CREATE TABLE public.clients (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES public.organizations(id), contact_user_id uuid REFERENCES public.profiles(user_id), name text NOT NULL, created_at timestamptz DEFAULT now());
CREATE TABLE public.leads (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, email text, source text, status text DEFAULT 'new', owner_id uuid REFERENCES public.profiles(user_id), created_at timestamptz DEFAULT now());
CREATE TABLE public.opportunities (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lead_id uuid REFERENCES public.leads(id), title text NOT NULL, stage text DEFAULT 'new', amount_cents bigint, owner_id uuid REFERENCES public.profiles(user_id), created_at timestamptz DEFAULT now());
CREATE TABLE public.service_categories (code text PRIMARY KEY, name text NOT NULL, description text, sort_order integer NOT NULL DEFAULT 0);
INSERT INTO public.service_categories(code,name,sort_order) VALUES
 ('Web','Growth Web',1),('Commerce','Growth Commerce',2),('Apps','Growth Apps',3),('Software','Growth Software',4),('AI','Growth AI',5),('Social','Growth Social',6),('Ads','Growth Ads',7),('Branding','Growth Branding',8),('Design','Growth Design',9),('Studio','Growth Studio',10),('SEO','Growth SEO',11),('Content','Growth Content',12),('Cloud','Growth Cloud',13),('Security','Growth Security',14),('Data','Growth Data',15),('Esports','Growth Esports',16),('Consulting','Growth Consulting',17);
CREATE TABLE public.services (
 code text PRIMARY KEY CHECK(code ~ '^LG-[0-9]{3}$'),
 category_code text NOT NULL REFERENCES public.service_categories(code), name text NOT NULL,
 summary text, details text, price_cents bigint CHECK(price_cents>=0), billing_unit text NOT NULL,
 phase text NOT NULL CHECK(phase IN ('Lançamento','Expansão','Futura')),
 availability text NOT NULL DEFAULT 'planned' CHECK(availability IN ('available','consultation','planned','unavailable')),
 deliverables jsonb NOT NULL DEFAULT '[]'::jsonb, requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
 estimated_days integer CHECK(estimated_days>=0), complements jsonb NOT NULL DEFAULT '[]'::jsonb,
 options jsonb NOT NULL DEFAULT '[]'::jsonb, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX services_filter_idx ON public.services(category_code,availability,billing_unit,price_cents);
CREATE TABLE public.service_options(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), service_code text REFERENCES public.services(code) ON DELETE CASCADE, label text NOT NULL, price_cents bigint CHECK(price_cents>=0), billing_unit text, active boolean NOT NULL DEFAULT true);
CREATE TABLE public.price_history(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, service_code text NOT NULL REFERENCES public.services(code), old_price_cents bigint, new_price_cents bigint, changed_by uuid REFERENCES public.profiles(user_id), changed_at timestamptz NOT NULL DEFAULT now());
CREATE OR REPLACE FUNCTION public.track_growth_price() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.price_cents IS DISTINCT FROM OLD.price_cents THEN
  INSERT INTO public.price_history(service_code,old_price_cents,new_price_cents,changed_by) VALUES(NEW.code,OLD.price_cents,NEW.price_cents,auth.uid());
 END IF;
 NEW.updated_at=now(); RETURN NEW;
END $$;
CREATE TRIGGER track_growth_price BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.track_growth_price();
CREATE TABLE public.plans (
 code text PRIMARY KEY, name text NOT NULL, setup_cents bigint CHECK(setup_cents>=0),
 monthly_cents bigint CHECK(monthly_cents>=0), scope text NOT NULL,
 availability text NOT NULL DEFAULT 'planned' CHECK(availability IN ('available','consultation','planned','unavailable')),
 features jsonb NOT NULL DEFAULT '[]'::jsonb, limits jsonb NOT NULL DEFAULT '{}'::jsonb, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.plan_features(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), plan_code text NOT NULL REFERENCES public.plans(code) ON DELETE CASCADE, label text NOT NULL, value text);
CREATE TABLE public.quotes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(user_id),
 organization_id uuid REFERENCES public.organizations(id), contact_name text, contact_email text, company text, phone text, segment text,
 objectives text[] NOT NULL DEFAULT '{}', description text NOT NULL CHECK(length(description) BETWEEN 15 AND 5000),
 functionality text, visual_references text, deadline text, budget_cents bigint CHECK(budget_cents>=0),
 maintenance boolean NOT NULL DEFAULT false, hosting boolean NOT NULL DEFAULT false,
 special_conditions text, status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','qualification','quoted','negotiation','approved','contracted','closed')),
 one_time_cents bigint NOT NULL DEFAULT 0, monthly_cents bigint NOT NULL DEFAULT 0,
 has_consultation boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX quotes_user_created_idx ON public.quotes(user_id,created_at DESC);
CREATE INDEX quotes_stage_idx ON public.quotes(status,created_at DESC);
CREATE TABLE public.quote_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), quote_id uuid NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
 service_code text NOT NULL REFERENCES public.services(code), service_name_snapshot text NOT NULL,
 billing_unit_snapshot text NOT NULL, unit_price_cents bigint,
 quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 1000), total_cents bigint,
 UNIQUE(quote_id,service_code)
);
CREATE TABLE public.proposals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), quote_id uuid NOT NULL REFERENCES public.quotes(id),
 client_user_id uuid NOT NULL REFERENCES public.profiles(user_id),
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','sent','changes_requested','accepted','rejected','expired')),
 version integer NOT NULL DEFAULT 1, created_by uuid NOT NULL REFERENCES public.profiles(user_id),
 valid_until date, accepted_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX proposals_client_idx ON public.proposals(client_user_id,status);
CREATE TABLE public.proposal_versions (
 proposal_id uuid NOT NULL REFERENCES public.proposals(id) ON DELETE CASCADE,
 version integer NOT NULL, body jsonb NOT NULL, one_time_cents bigint CHECK(one_time_cents>=0),
 monthly_cents bigint CHECK(monthly_cents>=0), discount_cents bigint NOT NULL DEFAULT 0 CHECK(discount_cents>=0),
 created_by uuid NOT NULL REFERENCES public.profiles(user_id), created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(proposal_id,version)
);
CREATE TABLE public.contracts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), proposal_id uuid REFERENCES public.proposals(id), status text NOT NULL DEFAULT 'pending', document_path text, created_at timestamptz DEFAULT now());
CREATE TABLE public.projects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES public.organizations(id), client_user_id uuid NOT NULL REFERENCES public.profiles(user_id),
 proposal_id uuid REFERENCES public.proposals(id), name text NOT NULL, description text, status text NOT NULL DEFAULT 'planning',
 starts_at date, due_at date, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.project_members(project_id uuid REFERENCES public.projects(id) ON DELETE CASCADE,user_id uuid REFERENCES public.profiles(user_id),role text DEFAULT 'member',PRIMARY KEY(project_id,user_id));
CREATE TABLE public.milestones(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,name text NOT NULL,position integer NOT NULL DEFAULT 0,status text NOT NULL DEFAULT 'pending',due_at date,completed_at timestamptz);
CREATE TABLE public.tasks(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,milestone_id uuid REFERENCES public.milestones(id),title text NOT NULL,status text NOT NULL DEFAULT 'todo',assignee_id uuid REFERENCES public.profiles(user_id),due_at date);
CREATE TABLE public.deliverables(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,title text NOT NULL,description text,storage_path text,version integer NOT NULL DEFAULT 1,status text NOT NULL DEFAULT 'draft',created_at timestamptz DEFAULT now());
CREATE TABLE public.approvals(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),deliverable_id uuid NOT NULL REFERENCES public.deliverables(id),user_id uuid NOT NULL REFERENCES public.profiles(user_id),decision text NOT NULL CHECK(decision IN ('approved','changes_requested')),comment text,created_at timestamptz DEFAULT now());
CREATE TABLE public.conversations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),project_id uuid REFERENCES public.projects(id),quote_id uuid REFERENCES public.quotes(id),created_at timestamptz DEFAULT now());
CREATE TABLE public.messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),conversation_id uuid NOT NULL REFERENCES public.conversations(id),sender_id uuid NOT NULL REFERENCES public.profiles(user_id),body text NOT NULL,created_at timestamptz DEFAULT now());
CREATE TABLE public.attachments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),owner_id uuid NOT NULL REFERENCES public.profiles(user_id),quote_id uuid REFERENCES public.quotes(id),project_id uuid REFERENCES public.projects(id),storage_path text NOT NULL,mime_type text NOT NULL,size_bytes bigint NOT NULL CHECK(size_bytes>=0),created_at timestamptz DEFAULT now());
CREATE TABLE public.subscriptions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),client_user_id uuid NOT NULL REFERENCES public.profiles(user_id),plan_code text REFERENCES public.plans(code),status text NOT NULL DEFAULT 'pending',starts_at date,renews_at date,created_at timestamptz DEFAULT now());
CREATE TABLE public.invoices(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),client_user_id uuid NOT NULL REFERENCES public.profiles(user_id),proposal_id uuid REFERENCES public.proposals(id),amount_cents bigint NOT NULL CHECK(amount_cents>=0),status text NOT NULL DEFAULT 'draft',due_at date,created_at timestamptz DEFAULT now());
CREATE TABLE public.payments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),invoice_id uuid NOT NULL REFERENCES public.invoices(id),provider text,provider_ref text UNIQUE,amount_cents bigint NOT NULL CHECK(amount_cents>=0),status text NOT NULL DEFAULT 'pending',verified_at timestamptz,created_at timestamptz DEFAULT now());
CREATE TABLE public.expenses(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),category text NOT NULL,amount_cents bigint NOT NULL CHECK(amount_cents>=0),incurred_at date,created_at timestamptz DEFAULT now());
CREATE TABLE public.support_tickets(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),client_user_id uuid NOT NULL REFERENCES public.profiles(user_id),project_id uuid REFERENCES public.projects(id),category text NOT NULL,priority text NOT NULL DEFAULT 'normal',subject text NOT NULL,description text NOT NULL,status text NOT NULL DEFAULT 'open',created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now());
CREATE TABLE public.notifications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles(user_id),event_key text NOT NULL UNIQUE,title text NOT NULL,body text,read_at timestamptz,created_at timestamptz DEFAULT now());
CREATE TABLE public.audit_logs(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,actor_id uuid REFERENCES public.profiles(user_id),event text NOT NULL,object_type text NOT NULL,object_id uuid,payload jsonb NOT NULL DEFAULT '{}'::jsonb,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.integrations(id text PRIMARY KEY,status text NOT NULL DEFAULT 'unconfigured',configuration jsonb NOT NULL DEFAULT '{}'::jsonb,updated_at timestamptz DEFAULT now());
CREATE TABLE public.platform_settings(key text PRIMARY KEY,value jsonb NOT NULL,updated_at timestamptz DEFAULT now());

-- Explicit grants and row security. The service role retains administrative maintenance access.
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['profiles','organizations','organization_members','roles','permissions','role_permissions','clients','leads','opportunities','service_categories','services','service_options','price_history','plans','plan_features','quotes','quote_items','proposals','proposal_versions','contracts','projects','project_members','milestones','tasks','deliverables','approvals','conversations','messages','attachments','subscriptions','invoices','payments','expenses','support_tickets','notifications','audit_logs','integrations','platform_settings'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON public.%I TO authenticated',t);
 END LOOP;
END $$;
GRANT SELECT ON public.service_categories,public.services,public.service_options,public.plans,public.plan_features TO anon;
CREATE POLICY public_categories ON public.service_categories FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY public_services ON public.services FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY public_plans ON public.plans FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY public_plan_features ON public.plan_features FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY own_profile ON public.profiles FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY admin_profile_update ON public.profiles FOR UPDATE TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_service_manage ON public.services FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_category_manage ON public.service_categories FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_plan_manage ON public.plans FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_plan_features ON public.plan_features FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_price_history ON public.price_history FOR SELECT TO authenticated USING(public.is_growth_admin());
CREATE POLICY own_quotes ON public.quotes FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY admin_quotes_update ON public.quotes FOR UPDATE TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY own_quote_items ON public.quote_items FOR SELECT TO authenticated USING(public.is_growth_admin() OR EXISTS(SELECT 1 FROM public.quotes q WHERE q.id=quote_id AND q.user_id=auth.uid()));
CREATE POLICY own_proposals ON public.proposals FOR SELECT TO authenticated USING(client_user_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY own_proposal_versions ON public.proposal_versions FOR SELECT TO authenticated USING(public.is_growth_admin() OR EXISTS(SELECT 1 FROM public.proposals p WHERE p.id=proposal_id AND p.client_user_id=auth.uid() AND p.status<>'draft'));
CREATE POLICY admin_proposals ON public.proposals FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_proposal_versions ON public.proposal_versions FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY own_projects ON public.projects FOR SELECT TO authenticated USING(client_user_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY admin_projects ON public.projects FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY own_milestones ON public.milestones FOR SELECT TO authenticated USING(public.is_growth_admin() OR EXISTS(SELECT 1 FROM public.projects p WHERE p.id=project_id AND p.client_user_id=auth.uid()));
CREATE POLICY own_deliverables ON public.deliverables FOR SELECT TO authenticated USING(public.is_growth_admin() OR EXISTS(SELECT 1 FROM public.projects p WHERE p.id=project_id AND p.client_user_id=auth.uid() AND status<>'draft'));
CREATE POLICY own_tickets ON public.support_tickets FOR SELECT TO authenticated USING(client_user_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY client_tickets ON public.support_tickets FOR INSERT TO authenticated WITH CHECK(client_user_id=auth.uid());
CREATE POLICY admin_tickets ON public.support_tickets FOR UPDATE TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY own_notifications ON public.notifications FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY own_notifications_update ON public.notifications FOR UPDATE TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
CREATE POLICY own_invoices ON public.invoices FOR SELECT TO authenticated USING(client_user_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY own_subscriptions ON public.subscriptions FOR SELECT TO authenticated USING(client_user_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY own_payments ON public.payments FOR SELECT TO authenticated USING(public.is_growth_admin() OR EXISTS(SELECT 1 FROM public.invoices i WHERE i.id=invoice_id AND i.client_user_id=auth.uid()));
CREATE POLICY admin_expenses ON public.expenses FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_audit_logs ON public.audit_logs FOR SELECT TO authenticated USING(public.is_growth_admin());
CREATE POLICY own_org ON public.organizations FOR SELECT TO authenticated USING(public.is_growth_admin() OR public.member_of_growth_org(id));
CREATE POLICY own_members ON public.organization_members FOR SELECT TO authenticated USING(public.is_growth_admin() OR public.member_of_growth_org(organization_id));
CREATE POLICY admin_organizations ON public.organizations FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_members ON public.organization_members FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_leads ON public.leads FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_opportunities ON public.opportunities FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_clients ON public.clients FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_platform_settings ON public.platform_settings FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_integrations ON public.integrations FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_service_options ON public.service_options FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY public_service_options ON public.service_options FOR SELECT TO anon,authenticated USING(active);
CREATE POLICY own_attachments ON public.attachments FOR SELECT TO authenticated USING(owner_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY own_attachments_insert ON public.attachments FOR INSERT TO authenticated WITH CHECK(owner_id=auth.uid());
CREATE POLICY own_approvals ON public.approvals FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_growth_admin());
CREATE POLICY admin_misc ON public.contracts FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY own_contracts ON public.contracts FOR SELECT TO authenticated USING(public.is_growth_admin() OR EXISTS(SELECT 1 FROM public.proposals p WHERE p.id=proposal_id AND p.client_user_id=auth.uid()));
CREATE POLICY admin_tasks ON public.tasks FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_milestones ON public.milestones FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_deliverables ON public.deliverables FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_project_members ON public.project_members FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_approvals ON public.approvals FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_conversations ON public.conversations FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY admin_messages ON public.messages FOR ALL TO authenticated USING(public.is_growth_admin()) WITH CHECK(public.is_growth_admin());
CREATE POLICY own_conversations ON public.conversations FOR SELECT TO authenticated USING(public.is_growth_admin() OR (quote_id IS NOT NULL AND EXISTS(SELECT 1 FROM public.quotes q WHERE q.id=quote_id AND q.user_id=auth.uid())) OR (project_id IS NOT NULL AND EXISTS(SELECT 1 FROM public.projects p WHERE p.id=project_id AND p.client_user_id=auth.uid())));
CREATE POLICY own_messages ON public.messages FOR SELECT TO authenticated USING(public.is_growth_admin() OR EXISTS(SELECT 1 FROM public.conversations c WHERE c.id=conversation_id AND ((c.quote_id IS NOT NULL AND EXISTS(SELECT 1 FROM public.quotes q WHERE q.id=c.quote_id AND q.user_id=auth.uid())) OR (c.project_id IS NOT NULL AND EXISTS(SELECT 1 FROM public.projects p WHERE p.id=c.project_id AND p.client_user_id=auth.uid())))));
-- No client direct writes for quotes, items, proposals, finance, approvals or audit. Dedicated functions enforce transitions.

CREATE OR REPLACE FUNCTION public.submit_growth_quote(payload jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid := auth.uid(); qid uuid; item jsonb; svc public.services%ROWTYPE; count_items integer; qty integer; one_time bigint:=0; monthly bigint:=0; has_custom boolean:=false; line_total bigint; budget bigint;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='28000'; END IF;
 IF jsonb_typeof(payload->'items') <> 'array' THEN RAISE EXCEPTION 'invalid_items'; END IF;
 count_items:=jsonb_array_length(payload->'items');
 IF count_items<1 OR count_items>40 THEN RAISE EXCEPTION 'invalid_item_count'; END IF;
 IF length(trim(coalesce(payload->>'description',''))) NOT BETWEEN 15 AND 5000 THEN RAISE EXCEPTION 'invalid_description'; END IF;
 IF (SELECT count(*) FROM public.quotes WHERE user_id=uid AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'rate_limited'; END IF;
 IF (payload->>'budget_cents') IS NOT NULL THEN
  budget:=(payload->>'budget_cents')::bigint;
  IF budget<0 OR budget>10000000000 THEN RAISE EXCEPTION 'invalid_budget'; END IF;
 END IF;
 INSERT INTO public.quotes(user_id,contact_name,contact_email,company,phone,segment,objectives,description,functionality,visual_references,deadline,budget_cents,maintenance,hosting,special_conditions)
 VALUES(uid,left(coalesce(payload->>'contact_name',''),100),left(coalesce(payload->>'contact_email',''),200),left(coalesce(payload->>'company',''),120),left(coalesce(payload->>'phone',''),35),left(coalesce(payload->>'segment',''),100),
  coalesce(ARRAY(SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(payload->'objectives')='array' THEN payload->'objectives' ELSE '[]'::jsonb END) LIMIT 12),'{}'),
  trim(payload->>'description'),left(coalesce(payload->>'functionality',''),2000),left(coalesce(payload->>'visual_references',''),1000),
  left(coalesce(payload->>'deadline',''),80),budget,coalesce((payload->>'maintenance')::boolean,false),coalesce((payload->>'hosting')::boolean,false),left(coalesce(payload->>'special_conditions',''),1000)) RETURNING id INTO qid;
 FOR item IN SELECT value FROM jsonb_array_elements(payload->'items') LOOP
  IF (item->>'quantity') !~ '^[0-9]{1,4}$' THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
  qty:=(item->>'quantity')::integer;
  IF qty NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
  SELECT * INTO svc FROM public.services WHERE code=item->>'code';
  IF NOT FOUND OR svc.availability='unavailable' THEN RAISE EXCEPTION 'service_unavailable'; END IF;
  IF EXISTS(SELECT 1 FROM public.quote_items WHERE quote_id=qid AND service_code=svc.code) THEN RAISE EXCEPTION 'duplicate_service'; END IF;
  line_total:=CASE WHEN svc.availability='available' AND svc.price_cents IS NOT NULL THEN svc.price_cents*qty ELSE NULL END;
  INSERT INTO public.quote_items(quote_id,service_code,service_name_snapshot,billing_unit_snapshot,unit_price_cents,quantity,total_cents)
  VALUES(qid,svc.code,svc.name,svc.billing_unit,CASE WHEN line_total IS NULL THEN NULL ELSE svc.price_cents END,qty,line_total);
  IF line_total IS NULL THEN has_custom:=true;
  ELSIF svc.billing_unit='mês' THEN monthly:=monthly+line_total;
  ELSE one_time:=one_time+line_total; END IF;
 END LOOP;
 UPDATE public.quotes SET one_time_cents=one_time,monthly_cents=monthly,has_consultation=has_custom WHERE id=qid;
 INSERT INTO public.audit_logs(actor_id,event,object_type,object_id) VALUES(uid,'quote.created','quote',qid);
 RETURN qid;
END $$;
REVOKE ALL ON FUNCTION public.submit_growth_quote(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_growth_quote(jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_growth_proposal(target_quote uuid, body jsonb, one_time bigint, monthly bigint, discount bigint, valid_until_date date, send_now boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE q public.quotes%ROWTYPE; pid uuid;
BEGIN
 IF NOT public.is_growth_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO q FROM public.quotes WHERE id=target_quote FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'quote_not_found'; END IF;
 IF one_time<0 OR monthly<0 OR discount<0 OR discount>one_time OR one_time>10000000000 OR monthly>10000000000 THEN RAISE EXCEPTION 'invalid_price'; END IF;
 IF length(coalesce(body->>'scope',''))<10 THEN RAISE EXCEPTION 'scope_required'; END IF;
 INSERT INTO public.proposals(quote_id,client_user_id,status,created_by,valid_until) VALUES(q.id,q.user_id,CASE WHEN send_now THEN 'sent' ELSE 'draft' END,auth.uid(),valid_until_date) RETURNING id INTO pid;
 INSERT INTO public.proposal_versions(proposal_id,version,body,one_time_cents,monthly_cents,discount_cents,created_by) VALUES(pid,1,body,one_time,monthly,discount,auth.uid());
 IF send_now THEN UPDATE public.quotes SET status='quoted',updated_at=now() WHERE id=q.id; END IF;
 INSERT INTO public.audit_logs(actor_id,event,object_type,object_id) VALUES(auth.uid(),'proposal.created','proposal',pid);
 RETURN pid;
END $$;
REVOKE ALL ON FUNCTION public.create_growth_proposal(uuid,jsonb,bigint,bigint,bigint,date,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_growth_proposal(uuid,jsonb,bigint,bigint,bigint,date,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.respond_growth_proposal(target uuid, decision text, note text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.proposals%ROWTYPE; next_status text;
BEGIN
 IF decision NOT IN ('accepted','rejected','changes_requested') THEN RAISE EXCEPTION 'invalid_decision'; END IF;
 SELECT * INTO p FROM public.proposals WHERE id=target FOR UPDATE;
 IF NOT FOUND OR p.client_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE='42501'; END IF;
 IF p.status NOT IN ('sent','changes_requested') THEN RAISE EXCEPTION 'invalid_status'; END IF;
 IF p.valid_until IS NOT NULL AND p.valid_until<current_date THEN RAISE EXCEPTION 'proposal_expired'; END IF;
 IF decision='changes_requested' AND length(trim(coalesce(note,'')))<3 THEN RAISE EXCEPTION 'note_required'; END IF;
 next_status:=decision;
 UPDATE public.proposals SET status=next_status,accepted_at=CASE WHEN decision='accepted' THEN now() ELSE NULL END,updated_at=now() WHERE id=target;
 IF decision='accepted' THEN UPDATE public.quotes SET status='approved',updated_at=now() WHERE id=p.quote_id; END IF;
 INSERT INTO public.audit_logs(actor_id,event,object_type,object_id,payload) VALUES(auth.uid(),'proposal.'||decision,'proposal',target,jsonb_build_object('note',left(coalesce(note,''),2000),'version',p.version));
 RETURN next_status;
END $$;
REVOKE ALL ON FUNCTION public.respond_growth_proposal(uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.respond_growth_proposal(uuid,text,text) TO authenticated;
COMMIT;
