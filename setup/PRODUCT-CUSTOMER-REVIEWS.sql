BEGIN;
CREATE TABLE IF NOT EXISTS public.customer_product_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 author_name text NOT NULL CHECK (char_length(author_name) BETWEEN 2 AND 80),
 rating smallint NOT NULL CHECK(rating BETWEEN 1 AND 5),
 body text NOT NULL CHECK(char_length(body) BETWEEN 3 AND 2000),
 hidden boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(product_id,user_id)
);
CREATE INDEX IF NOT EXISTS customer_product_reviews_public_idx ON public.customer_product_reviews(product_id,created_at DESC) WHERE hidden=false;
ALTER TABLE public.customer_product_reviews ENABLE ROW LEVEL SECURITY;
-- Data is exposed through bounded RPCs only. Public callers never receive user IDs.
REVOKE ALL ON public.customer_product_reviews FROM anon, authenticated;
CREATE OR REPLACE FUNCTION public.submit_product_review(_product_id uuid,_name text,_rating integer,_body text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE review_id uuid; previous_time timestamptz;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'LOGIN_REQUIRED'; END IF;
 IF _rating IS NULL OR _rating NOT BETWEEN 1 AND 5 OR char_length(trim(coalesce(_name,''))) NOT BETWEEN 2 AND 80 OR char_length(trim(coalesce(_body,''))) NOT BETWEEN 3 AND 2000 THEN RAISE EXCEPTION 'INVALID_REVIEW'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.products WHERE id=_product_id AND status='published' AND active IS DISTINCT FROM false) THEN RAISE EXCEPTION 'PRODUCT_UNAVAILABLE'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 SELECT max(updated_at) INTO previous_time FROM public.customer_product_reviews WHERE user_id=auth.uid();
 IF previous_time > now()-interval '30 seconds' THEN RAISE EXCEPTION 'PLEASE_WAIT_30_SECONDS'; END IF;
 -- Updating a hidden review does not make it visible again.
 INSERT INTO public.customer_product_reviews(product_id,user_id,author_name,rating,body)
 VALUES(_product_id,auth.uid(),trim(_name),_rating,trim(_body))
 ON CONFLICT(product_id,user_id) DO UPDATE SET author_name=excluded.author_name,rating=excluded.rating,body=excluded.body,updated_at=now()
 RETURNING id INTO review_id;
 RETURN review_id;
END $$;
CREATE OR REPLACE FUNCTION public.my_product_review(_product_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL THEN RETURN NULL; END IF;
 RETURN (SELECT jsonb_build_object('name',author_name,'rating',rating,'body',body,'hidden',hidden) FROM public.customer_product_reviews WHERE product_id=_product_id AND user_id=auth.uid());
END $$;
CREATE OR REPLACE FUNCTION public.product_customer_reviews(_product_id uuid,_page integer DEFAULT 0) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 IF _page IS NULL OR _page<0 OR _page>100000 THEN RAISE EXCEPTION 'INVALID_PAGE'; END IF;
 WITH visible AS (SELECT r.* FROM public.customer_product_reviews r JOIN public.products p ON p.id=r.product_id WHERE r.product_id=_product_id AND r.hidden=false AND p.status='published' AND p.active IS DISTINCT FROM false), paged AS(SELECT * FROM visible ORDER BY created_at DESC,id LIMIT 20 OFFSET _page*20)
 SELECT jsonb_build_object('total',(SELECT count(*) FROM visible),'rows',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',author_name,'rating',rating,'body',body,'created_at',created_at) ORDER BY created_at DESC,id) FROM paged),'[]'::jsonb)) INTO result;
 RETURN result;
END $$;
-- Replace legacy media-derived rating: only real customer star submissions count.
CREATE OR REPLACE FUNCTION public.public_product_review_stats()
RETURNS TABLE(product_id uuid,count bigint,rating numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT r.product_id,count(*),avg(r.rating::numeric)
 FROM public.customer_product_reviews r JOIN public.products p ON p.id=r.product_id
 WHERE r.hidden=false AND p.status='published' AND p.active IS DISTINCT FROM false GROUP BY r.product_id;
$$;
CREATE OR REPLACE FUNCTION public.admin_customer_product_reviews(_page integer DEFAULT 0,_search text DEFAULT '',_state text DEFAULT 'all') RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'ADMIN_REQUIRED'; END IF;
 IF _page IS NULL OR _page<0 OR _page>100000 OR _state IS NULL OR _state NOT IN('all','visible','hidden') OR char_length(coalesce(_search,''))>100 THEN RAISE EXCEPTION 'INVALID_FILTER'; END IF;
 WITH selected AS(SELECT r.*,p.name_bn product_name FROM public.customer_product_reviews r JOIN public.products p ON p.id=r.product_id WHERE (_state='all' OR r.hidden=(_state='hidden')) AND (coalesce(_search,'')='' OR r.author_name ILIKE '%'||_search||'%' OR r.body ILIKE '%'||_search||'%' OR p.name_bn ILIKE '%'||_search||'%')),paged AS(SELECT * FROM selected ORDER BY created_at DESC,id LIMIT 20 OFFSET _page*20)
 SELECT jsonb_build_object('total',(SELECT count(*) FROM selected),'rows',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',author_name,'product_name',product_name,'rating',rating,'body',body,'hidden',hidden,'created_at',created_at) ORDER BY created_at DESC,id) FROM paged),'[]'::jsonb)) INTO result;
 RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.manage_customer_product_review(_id uuid,_action text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'ADMIN_REQUIRED'; END IF;
 IF _action='hide' THEN UPDATE public.customer_product_reviews SET hidden=true WHERE id=_id;
 ELSIF _action='show' THEN UPDATE public.customer_product_reviews SET hidden=false WHERE id=_id;
 ELSIF _action='delete' THEN DELETE FROM public.customer_product_reviews WHERE id=_id;
 ELSE RAISE EXCEPTION 'INVALID_ACTION'; END IF;
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.submit_product_review(uuid,text,integer,text),public.my_product_review(uuid),public.product_customer_reviews(uuid,integer),public.public_product_review_stats(),public.admin_customer_product_reviews(integer,text,text),public.manage_customer_product_review(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.product_customer_reviews(uuid,integer),public.public_product_review_stats() TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_product_review(uuid,text,integer,text),public.my_product_review(uuid),public.admin_customer_product_reviews(integer,text,text),public.manage_customer_product_review(uuid,text) TO authenticated;
COMMIT;
