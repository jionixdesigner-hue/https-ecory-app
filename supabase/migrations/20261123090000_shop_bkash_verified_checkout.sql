BEGIN;

CREATE TABLE public.shop_bkash_checkouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  access_key uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  user_id uuid,
  checkout jsonb NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  payment_url text NOT NULL,
  trx_id text,
  order_code text UNIQUE,
  verified_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  verified_at timestamptz
);
CREATE UNIQUE INDEX shop_bkash_verified_trx ON public.shop_bkash_checkouts (trx_id) WHERE verified_at IS NOT NULL;
ALTER TABLE public.shop_bkash_checkouts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shop_bkash_checkouts FROM PUBLIC, anon, authenticated;

-- Reuse the existing stock, shipping, offer, promo and spin checks.
CREATE FUNCTION public.place_shop_bkash_checkout(p jsonb)
RETURNS text LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  offer uuid := nullif(p->>'offer', '')::uuid;
  qty int := coalesce((p->>'qty')::int, 1);
BEGIN
  IF p->>'award' IS NOT NULL THEN
    PERFORM 1 FROM public.guest_spin_awards
    WHERE id = (p->>'award')::uuid AND order_code IS NULL FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Spin offer already used or unavailable'; END IF;
    RETURN public.place_saved_spin_order((p->>'award')::uuid,p->>'promo',p->>'token',
      (p->>'discount')::int,p->>'name',p->>'phone',p->>'address',p->>'area','bkash',
      p->>'note',p->'items',offer,qty);
  ELSIF p->>'promo' IS NOT NULL THEN
    RETURN public.place_order_with_promo(p->>'name',p->>'phone',p->>'address',p->>'area','bkash',
      p->>'note',p->'items',p->>'promo',(p->>'discount')::int,offer,qty);
  ELSIF offer IS NOT NULL THEN
    RETURN public.place_offer_order(offer,qty,p->>'name',p->>'phone',p->>'address',
      p->>'area','bkash',p->>'note');
  END IF;
  RETURN public.place_order(p->>'name',p->>'phone',p->>'address',p->>'area','bkash','',p->'items',p->>'note');
END;
$$;
REVOKE ALL ON FUNCTION public.place_shop_bkash_checkout(jsonb) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.start_shop_bkash_checkout(p_checkout jsonb, p_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  draft public.shop_bkash_checkouts;
  url text;
  quoted_order_code text;
  total_amount int;
BEGIN
  IF p_key IS NULL OR p_checkout IS NULL OR octet_length(p_checkout::text) > 16000
    OR coalesce(p_checkout->>'phone','') !~ '^01[0-9]{9}$'
    OR coalesce(p_checkout->>'area','') NOT IN ('dhaka','outside')
    OR jsonb_typeof(p_checkout->'items') IS DISTINCT FROM 'array'
    THEN RAISE EXCEPTION 'Invalid checkout details'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_key::text,0));
  SELECT * INTO draft FROM public.shop_bkash_checkouts WHERE access_key = p_key;
  IF FOUND THEN
    IF draft.user_id IS DISTINCT FROM auth.uid() OR draft.checkout IS DISTINCT FROM p_checkout THEN
      RAISE EXCEPTION 'Checkout already started';
    END IF;
    RETURN jsonb_build_object('amount',draft.amount,'url',draft.payment_url,'reference',draft.id);
  END IF;
  SELECT shop_bkash_payment_link INTO url FROM public.site_settings
    WHERE id = 1 AND payments->>'bkash' = 'true';
  IF coalesce(url,'') = '' THEN RAISE EXCEPTION 'Shop bKash link is unavailable'; END IF;

  -- Calculate the exact payable amount while rolling back any provisional writes.
  BEGIN
    quoted_order_code := public.place_shop_bkash_checkout(p_checkout);
    SELECT total INTO STRICT total_amount FROM public.orders WHERE orders.code = quoted_order_code;
    RAISE SQLSTATE 'ZB001' USING MESSAGE = 'Quote only';
  EXCEPTION WHEN SQLSTATE 'ZB001' THEN NULL;
  END;

  INSERT INTO public.shop_bkash_checkouts (access_key,user_id,checkout,amount,payment_url)
  VALUES (p_key,auth.uid(),p_checkout,total_amount,url) RETURNING * INTO draft;
  RETURN jsonb_build_object('amount',draft.amount,'url',url,'reference',draft.id);
END;
$$;

CREATE FUNCTION public.submit_shop_bkash_trx(p_key uuid, p_trx text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE normalized text := upper(trim(p_trx));
BEGIN
  IF coalesce(normalized,'') !~ '^[A-Z0-9]{8,30}$' THEN RAISE EXCEPTION 'Invalid bKash TrxID'; END IF;
  UPDATE public.shop_bkash_checkouts
  SET trx_id = normalized, submitted_at = now()
  WHERE access_key = p_key AND verified_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment request already verified or not found'; END IF;
END;
$$;

CREATE FUNCTION public.shop_bkash_checkout_status(p_key uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object('reference',id,'amount',amount,'url',payment_url,
    'submitted',submitted_at IS NOT NULL,'order_code',order_code)
  FROM public.shop_bkash_checkouts WHERE access_key = p_key;
$$;

CREATE FUNCTION public.list_shop_bkash_for_verification(p_offset int DEFAULT 0)
RETURNS TABLE (id uuid, amount int, trx_id text, customer text, phone text, submitted_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  RETURN QUERY SELECT d.id,d.amount,d.trx_id,d.checkout->>'name',d.checkout->>'phone',d.submitted_at
    FROM public.shop_bkash_checkouts d
    WHERE d.submitted_at IS NOT NULL AND d.verified_at IS NULL
    ORDER BY d.submitted_at,d.id LIMIT 21 OFFSET greatest(0,p_offset);
END;
$$;

CREATE FUNCTION public.approve_shop_bkash_checkout(p_id uuid, p_trx text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  agent uuid := auth.uid();
  draft public.shop_bkash_checkouts;
  order_number text;
  saved_claims text := current_setting('request.jwt.claims',true);
  saved_subject text := current_setting('request.jwt.claim.sub',true);
BEGIN
  IF NOT coalesce(public.has_role(agent,'admin'),false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO STRICT draft FROM public.shop_bkash_checkouts WHERE id = p_id FOR UPDATE;
  IF draft.trx_id IS NULL OR draft.trx_id IS DISTINCT FROM upper(trim(p_trx)) THEN
    RAISE EXCEPTION 'TrxID changed; check the submitted payment again';
  END IF;
  IF draft.order_code IS NOT NULL THEN RETURN draft.order_code; END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('shop-bkash:' || draft.trx_id,0));
  IF EXISTS (SELECT 1 FROM public.orders WHERE upper(trx_id) = draft.trx_id AND payment_status = 'paid') THEN
    RAISE EXCEPTION 'This TrxID is already used';
  END IF;

  -- Existing checkout functions associate the order and coupons with auth.uid().
  PERFORM set_config('request.jwt.claim.sub',coalesce(draft.user_id::text,''),true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',draft.user_id,'role',
    CASE WHEN draft.user_id IS NULL THEN 'anon' ELSE 'authenticated' END)::text,true);
  order_number := public.place_shop_bkash_checkout(draft.checkout);
  PERFORM set_config('request.jwt.claim.sub',coalesce(saved_subject,''),true);
  PERFORM set_config('request.jwt.claims',coalesce(saved_claims,''),true);

  UPDATE public.orders SET payment_status = 'paid',paid_amount = total,trx_id = draft.trx_id
    WHERE code = order_number AND total = draft.amount AND payment_method = 'bkash';
  IF NOT FOUND THEN RAISE EXCEPTION 'Order total changed; reconcile this payment before placing the order'; END IF;
  UPDATE public.shop_bkash_checkouts SET order_code = order_number,verified_at = now(),verified_by = agent
    WHERE id = draft.id;
  RETURN order_number;
END;
$$;

REVOKE ALL ON FUNCTION public.start_shop_bkash_checkout(jsonb,uuid), public.submit_shop_bkash_trx(uuid,text),
  public.shop_bkash_checkout_status(uuid), public.list_shop_bkash_for_verification(int),
  public.approve_shop_bkash_checkout(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_shop_bkash_checkout(jsonb,uuid), public.submit_shop_bkash_trx(uuid,text),
  public.shop_bkash_checkout_status(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_shop_bkash_for_verification(int),
  public.approve_shop_bkash_checkout(uuid,text) TO authenticated;

COMMIT;
NOTIFY pgrst, 'reload schema';
