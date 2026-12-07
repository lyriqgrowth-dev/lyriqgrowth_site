-- Allow a plan by itself or together with services, preserving price snapshots.
BEGIN;
ALTER TABLE public.quote_items ALTER COLUMN service_code DROP NOT NULL;
ALTER TABLE public.quote_items ADD COLUMN plan_code text REFERENCES public.plans(code);
ALTER TABLE public.quote_items ADD CONSTRAINT quote_item_exactly_one_source
  CHECK ((service_code IS NOT NULL) <> (plan_code IS NOT NULL));
CREATE UNIQUE INDEX quote_items_plan_unique ON public.quote_items(quote_id,plan_code) WHERE plan_code IS NOT NULL;

CREATE OR REPLACE FUNCTION public.submit_growth_quote(payload jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid := auth.uid(); qid uuid; item jsonb; svc public.services%ROWTYPE; pl public.plans%ROWTYPE;
 count_items integer; qty integer; one_time bigint:=0; monthly bigint:=0; has_custom boolean:=false;
 line_total bigint; budget bigint; selected_plan text:=nullif(payload->>'plan_code','');
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'authentication_required' USING ERRCODE='28000'; END IF;
 IF jsonb_typeof(payload->'items') <> 'array' THEN RAISE EXCEPTION 'invalid_items'; END IF;
 count_items:=jsonb_array_length(payload->'items');
 IF count_items>40 OR (count_items=0 AND selected_plan IS NULL) THEN RAISE EXCEPTION 'invalid_item_count'; END IF;
 IF length(trim(coalesce(payload->>'description',''))) NOT BETWEEN 15 AND 5000 THEN RAISE EXCEPTION 'invalid_description'; END IF;
 IF (SELECT count(*) FROM public.quotes WHERE user_id=uid AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'rate_limited'; END IF;
 IF (payload->>'budget_cents') IS NOT NULL THEN
  budget:=(payload->>'budget_cents')::bigint;
  IF budget<0 OR budget>10000000000 THEN RAISE EXCEPTION 'invalid_budget'; END IF;
 END IF;
 IF selected_plan IS NOT NULL THEN
  SELECT * INTO pl FROM public.plans WHERE code=selected_plan;
  IF NOT FOUND OR pl.availability='unavailable' THEN RAISE EXCEPTION 'plan_unavailable'; END IF;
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
 IF selected_plan IS NOT NULL THEN
  INSERT INTO public.quote_items(quote_id,plan_code,service_name_snapshot,billing_unit_snapshot,unit_price_cents,quantity,total_cents)
  VALUES(qid,pl.code,pl.name,CASE WHEN pl.monthly_cents IS NOT NULL THEN 'mês' ELSE 'projeto' END,
    CASE WHEN pl.availability='available' THEN coalesce(pl.monthly_cents,pl.setup_cents) ELSE NULL END,1,
    CASE WHEN pl.availability='available' THEN coalesce(pl.monthly_cents,pl.setup_cents) ELSE NULL END);
  IF pl.availability<>'available' OR (pl.monthly_cents IS NULL AND pl.setup_cents IS NULL) THEN has_custom:=true;
  ELSE one_time:=one_time+coalesce(pl.setup_cents,0);monthly:=monthly+coalesce(pl.monthly_cents,0); END IF;
 END IF;
 UPDATE public.quotes SET one_time_cents=one_time,monthly_cents=monthly,has_consultation=has_custom WHERE id=qid;
 INSERT INTO public.audit_logs(actor_id,event,object_type,object_id) VALUES(uid,'quote.created','quote',qid);
 RETURN qid;
END $$;
COMMIT;
