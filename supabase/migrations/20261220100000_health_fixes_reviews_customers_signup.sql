-- Health check fixes (20 Dec 2026)
-- 1. Product customer reviews: table + RPCs the app already calls.
--    public_product_review_stats() is left as it is (it already rates from admin reviews).
-- 2. admin_customers(): admin-only customer directory used by Admin → গ্রাহক.
-- 3. Signup guard: no account without a real name and a valid email or BD mobile.
-- 4. Cash on delivery orders become paid when marked delivered.

BEGIN;

-- 1. Product customer reviews ------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_product_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 author_name text NOT NULL CHECK (char_length(author_name) BETWEEN 2 AND 80),
 rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
 body text NOT NULL CHECK (char_length(body) BETWEEN 3 AND 2000),
 hidden boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (product_id, user_id)
);
CREATE INDEX IF NOT EXISTS customer_product_reviews_public_idx
 ON public.customer_product_reviews (product_id, created_at DESC) WHERE hidden = false;
CREATE INDEX IF NOT EXISTS customer_product_reviews_user_idx
 ON public.customer_product_reviews (user_id);
ALTER TABLE public.customer_product_reviews ENABLE ROW LEVEL SECURITY;
-- Data is exposed through bounded RPCs only. Public callers never receive user IDs.
REVOKE ALL ON public.customer_product_reviews FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.submit_product_review(_product_id uuid, _name text, _rating integer, _body text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE review_id uuid; previous_time timestamptz;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'LOGIN_REQUIRED'; END IF;
 IF _rating IS NULL OR _rating NOT BETWEEN 1 AND 5
  OR char_length(trim(coalesce(_name, ''))) NOT BETWEEN 2 AND 80
  OR char_length(trim(coalesce(_body, ''))) NOT BETWEEN 3 AND 2000 THEN RAISE EXCEPTION 'INVALID_REVIEW'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.products WHERE id = _product_id AND status = 'published' AND active IS DISTINCT FROM false)
  THEN RAISE EXCEPTION 'PRODUCT_UNAVAILABLE'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
 SELECT max(updated_at) INTO previous_time FROM public.customer_product_reviews WHERE user_id = auth.uid();
 IF previous_time > now() - interval '30 seconds' THEN RAISE EXCEPTION 'PLEASE_WAIT_30_SECONDS'; END IF;
 -- Updating a hidden review does not make it visible again.
 INSERT INTO public.customer_product_reviews (product_id, user_id, author_name, rating, body)
 VALUES (_product_id, auth.uid(), trim(_name), _rating, trim(_body))
 ON CONFLICT (product_id, user_id) DO UPDATE
  SET author_name = excluded.author_name, rating = excluded.rating, body = excluded.body, updated_at = now()
 RETURNING id INTO review_id;
 RETURN review_id;
END $$;

CREATE OR REPLACE FUNCTION public.my_product_review(_product_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.uid() IS NULL THEN RETURN NULL; END IF;
 RETURN (SELECT jsonb_build_object('name', author_name, 'rating', rating, 'body', body, 'hidden', hidden)
  FROM public.customer_product_reviews WHERE product_id = _product_id AND user_id = auth.uid());
END $$;

CREATE OR REPLACE FUNCTION public.product_customer_reviews(_product_id uuid, _page integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
 IF _page IS NULL OR _page < 0 OR _page > 100000 THEN RAISE EXCEPTION 'INVALID_PAGE'; END IF;
 WITH visible AS (
  SELECT r.* FROM public.customer_product_reviews r JOIN public.products p ON p.id = r.product_id
  WHERE r.product_id = _product_id AND r.hidden = false AND p.status = 'published' AND p.active IS DISTINCT FROM false
 ), paged AS (SELECT * FROM visible ORDER BY created_at DESC, id LIMIT 20 OFFSET _page * 20)
 SELECT jsonb_build_object(
  'total', (SELECT count(*) FROM visible),
  'rows', coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'name', author_name, 'rating', rating, 'body', body, 'created_at', created_at)
   ORDER BY created_at DESC, id) FROM paged), '[]'::jsonb)) INTO result;
 RETURN result;
END $$;

CREATE OR REPLACE FUNCTION public.admin_customer_product_reviews(_page integer DEFAULT 0, _search text DEFAULT '', _state text DEFAULT 'all')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(), 'admin'), false) THEN RAISE EXCEPTION 'ADMIN_REQUIRED'; END IF;
 IF _page IS NULL OR _page < 0 OR _page > 100000 OR _state IS NULL OR _state NOT IN ('all', 'visible', 'hidden')
  OR char_length(coalesce(_search, '')) > 100 THEN RAISE EXCEPTION 'INVALID_FILTER'; END IF;
 WITH selected AS (
  SELECT r.*, p.name_bn AS product_name FROM public.customer_product_reviews r JOIN public.products p ON p.id = r.product_id
  WHERE (_state = 'all' OR r.hidden = (_state = 'hidden'))
   AND (coalesce(_search, '') = '' OR r.author_name ILIKE '%' || _search || '%' OR r.body ILIKE '%' || _search || '%' OR p.name_bn ILIKE '%' || _search || '%')
 ), paged AS (SELECT * FROM selected ORDER BY created_at DESC, id LIMIT 20 OFFSET _page * 20)
 SELECT jsonb_build_object(
  'total', (SELECT count(*) FROM selected),
  'rows', coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'name', author_name, 'product_name', product_name, 'rating', rating,
   'body', body, 'hidden', hidden, 'created_at', created_at) ORDER BY created_at DESC, id) FROM paged), '[]'::jsonb)) INTO result;
 RETURN result;
END $$;

CREATE OR REPLACE FUNCTION public.manage_customer_product_review(_id uuid, _action text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(), 'admin'), false) THEN RAISE EXCEPTION 'ADMIN_REQUIRED'; END IF;
 IF _action = 'hide' THEN UPDATE public.customer_product_reviews SET hidden = true WHERE id = _id;
 ELSIF _action = 'show' THEN UPDATE public.customer_product_reviews SET hidden = false WHERE id = _id;
 ELSIF _action = 'delete' THEN DELETE FROM public.customer_product_reviews WHERE id = _id;
 ELSE RAISE EXCEPTION 'INVALID_ACTION'; END IF;
 RETURN FOUND;
END $$;

REVOKE ALL ON FUNCTION public.submit_product_review(uuid, text, integer, text), public.my_product_review(uuid),
 public.product_customer_reviews(uuid, integer), public.admin_customer_product_reviews(integer, text, text),
 public.manage_customer_product_review(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_customer_reviews(uuid, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_product_review(uuid, text, integer, text), public.my_product_review(uuid),
 public.admin_customer_product_reviews(integer, text, text), public.manage_customer_product_review(uuid, text) TO authenticated;

-- 2. Admin customer directory -----------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_customers(_search text DEFAULT '', _page integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE result jsonb; q text := trim(coalesce(_search, ''));
BEGIN
 IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(), 'admin'), false) THEN RAISE EXCEPTION 'ADMIN_REQUIRED'; END IF;
 IF _page IS NULL OR _page < 0 OR _page > 100000 OR char_length(q) > 100 THEN RAISE EXCEPTION 'INVALID_FILTER'; END IF;
 WITH base AS (
  SELECT u.id,
   coalesce(nullif(trim(p.full_name), ''), nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), '') AS full_name,
   coalesce(nullif(p.phone, ''), nullif(u.raw_user_meta_data ->> 'phone', ''), nullif(regexp_replace(coalesce(u.phone, ''), '^\+?88', ''), ''), '') AS phone,
   coalesce(nullif(u.email, ''), nullif(p.email, ''), '') AS email,
   coalesce(p.avatar, '') AS avatar,
   u.created_at, u.last_sign_in_at,
   (u.email_confirmed_at IS NOT NULL) AS email_verified
  FROM auth.users u LEFT JOIN public.profiles p ON p.id = u.id
  WHERE u.deleted_at IS NULL
 ), selected AS (
  SELECT b.* FROM base b
  WHERE q = '' OR b.full_name ILIKE '%' || q || '%' OR b.phone ILIKE '%' || q || '%' OR b.email ILIKE '%' || q || '%'
 ), paged AS (SELECT * FROM selected ORDER BY created_at DESC, id LIMIT 25 OFFSET _page * 25)
 SELECT jsonb_build_object(
  'total', (SELECT count(*) FROM selected),
  'rows', coalesce((SELECT jsonb_agg(jsonb_build_object(
    'id', c.id, 'full_name', c.full_name, 'phone', c.phone, 'email', c.email, 'avatar', c.avatar,
    'created_at', c.created_at, 'last_sign_in_at', c.last_sign_in_at, 'email_verified', c.email_verified,
    'order_count', (SELECT count(*) FROM public.orders o WHERE o.user_id = c.id),
    'addresses', coalesce((SELECT jsonb_agg(jsonb_build_object('id', a.id, 'label', coalesce(a.label, ''), 'name', coalesce(a.name, ''),
      'phone', coalesce(a.phone, ''), 'address', coalesce(a.address, ''), 'area', coalesce(a.area, ''), 'is_default', coalesce(a.is_default, false))
      ORDER BY a.is_default DESC, a.created_at) FROM public.addresses a WHERE a.user_id = c.id), '[]'::jsonb)
   ) ORDER BY c.created_at DESC, c.id) FROM paged c), '[]'::jsonb)) INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.admin_customers(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_customers(text, integer) TO authenticated;

-- 3. Signup guard -------------------------------------------------------------
-- Every new account must carry a real name (at least two letters) and a valid
-- email or Bangladeshi mobile number, whichever app or API creates it.
CREATE OR REPLACE FUNCTION public.require_signup_details()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
 full_name text := trim(coalesce(NEW.raw_user_meta_data ->> 'full_name', ''));
 letters text;
 has_email boolean := coalesce(NEW.email, '') ~ '^[^@[:space:]]+@[^@[:space:]]+\.[A-Za-z]{2,}$';
 has_phone boolean := coalesce(NEW.phone, '') ~ '^\+?8801[3-9][0-9]{8}$';
BEGIN
 letters := regexp_replace(full_name, '[[:space:][:punct:][:digit:]০-৯]', '', 'g');
 IF char_length(letters) < 2 OR char_length(full_name) > 100 THEN
  RAISE EXCEPTION 'SIGNUP_NAME_REQUIRED' USING ERRCODE = 'check_violation';
 END IF;
 IF NOT has_email AND NOT has_phone THEN
  RAISE EXCEPTION 'SIGNUP_CONTACT_REQUIRED' USING ERRCODE = 'check_violation';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.require_signup_details() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS ecory_require_signup_details ON auth.users;
CREATE TRIGGER ecory_require_signup_details BEFORE INSERT ON auth.users
 FOR EACH ROW EXECUTE FUNCTION public.require_signup_details();

-- 4. Cash on delivery: delivered means the cash was collected -----------------
CREATE OR REPLACE FUNCTION public.mark_cod_paid_on_delivery()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF NEW.status = 'delivered' AND OLD.status IS DISTINCT FROM 'delivered'
  AND NEW.payment_method = 'cod' AND coalesce(NEW.payment_status, 'unpaid') <> 'paid' THEN
  NEW.payment_status := 'paid';
  NEW.paid_amount := NEW.total;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.mark_cod_paid_on_delivery() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS ecory_mark_cod_paid_on_delivery ON public.orders;
CREATE TRIGGER ecory_mark_cod_paid_on_delivery BEFORE UPDATE OF status ON public.orders
 FOR EACH ROW EXECUTE FUNCTION public.mark_cod_paid_on_delivery();

-- Orders already delivered by cash before this rule existed.
UPDATE public.orders SET payment_status = 'paid', paid_amount = total
 WHERE status = 'delivered' AND payment_method = 'cod' AND coalesce(payment_status, 'unpaid') <> 'paid';

COMMIT;
