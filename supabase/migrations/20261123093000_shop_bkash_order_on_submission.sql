BEGIN;

CREATE FUNCTION public.create_pending_shop_bkash_order(draft public.shop_bkash_checkouts)
RETURNS text LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  order_number text;
  saved_claims text := current_setting('request.jwt.claims',true);
  saved_subject text := current_setting('request.jwt.claim.sub',true);
BEGIN
  -- Existing checkout functions associate the order and coupons with auth.uid().
  PERFORM set_config('request.jwt.claim.sub',coalesce(draft.user_id::text,''),true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',draft.user_id,'role',
    CASE WHEN draft.user_id IS NULL THEN 'anon' ELSE 'authenticated' END)::text,true);
  order_number := public.place_shop_bkash_checkout(draft.checkout);
  PERFORM set_config('request.jwt.claim.sub',coalesce(saved_subject,''),true);
  PERFORM set_config('request.jwt.claims',coalesce(saved_claims,''),true);

  IF NOT EXISTS (
    SELECT 1 FROM public.orders WHERE code = order_number AND total = draft.amount
      AND payment_method = 'bkash' AND status <> 'cancelled'
  ) THEN RAISE EXCEPTION 'Order total changed; contact support to reconcile this payment'; END IF;
  RETURN order_number;
END;
$$;
REVOKE ALL ON FUNCTION public.create_pending_shop_bkash_order(public.shop_bkash_checkouts)
  FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.submit_shop_bkash_trx(p_key uuid, p_trx text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  normalized text := upper(trim(p_trx));
  draft public.shop_bkash_checkouts;
  order_number text;
BEGIN
  IF coalesce(normalized,'') !~ '^[A-Z0-9]{8,30}$' THEN RAISE EXCEPTION 'Invalid bKash TrxID'; END IF;
  SELECT * INTO draft FROM public.shop_bkash_checkouts WHERE access_key = p_key FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment request not found'; END IF;
  IF draft.verified_at IS NOT NULL THEN
    IF draft.trx_id = normalized THEN RETURN; END IF;
    RAISE EXCEPTION 'Payment already verified';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('shop-bkash:' || normalized,0));
  IF EXISTS (SELECT 1 FROM public.orders WHERE upper(trx_id) = normalized AND payment_status = 'paid')
    OR EXISTS (SELECT 1 FROM public.shop_bkash_checkouts WHERE trx_id = normalized AND id <> draft.id)
    THEN RAISE EXCEPTION 'This TrxID is already used'; END IF;
  order_number := coalesce(draft.order_code, public.create_pending_shop_bkash_order(draft));
  UPDATE public.shop_bkash_checkouts
  SET trx_id = normalized, submitted_at = now(), order_code = order_number
  WHERE id = draft.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.shop_bkash_checkout_status(p_key uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object('reference',id,'amount',amount,'url',payment_url,
    'submitted',submitted_at IS NOT NULL,'order_code',order_code,'paid',verified_at IS NOT NULL)
  FROM public.shop_bkash_checkouts WHERE access_key = p_key;
$$;

CREATE OR REPLACE FUNCTION public.approve_shop_bkash_checkout(p_id uuid, p_trx text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  agent uuid := auth.uid();
  draft public.shop_bkash_checkouts;
  order_number text;
BEGIN
  IF NOT coalesce(public.has_role(agent,'admin'),false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  SELECT * INTO STRICT draft FROM public.shop_bkash_checkouts WHERE id = p_id FOR UPDATE;
  IF draft.trx_id IS NULL OR draft.trx_id IS DISTINCT FROM upper(trim(p_trx)) THEN
    RAISE EXCEPTION 'TrxID changed; check the submitted payment again';
  END IF;
  IF draft.verified_at IS NOT NULL THEN RETURN draft.order_code; END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('shop-bkash:' || draft.trx_id,0));
  IF EXISTS (SELECT 1 FROM public.orders WHERE upper(trx_id) = draft.trx_id AND payment_status = 'paid') THEN
    RAISE EXCEPTION 'This TrxID is already used';
  END IF;

  order_number := coalesce(draft.order_code, public.create_pending_shop_bkash_order(draft));

  UPDATE public.orders SET payment_status = 'paid',paid_amount = total,trx_id = draft.trx_id
    WHERE code = order_number AND total = draft.amount AND payment_method = 'bkash' AND status <> 'cancelled';
  IF NOT FOUND THEN RAISE EXCEPTION 'Order total changed; reconcile this payment before placing the order'; END IF;
  UPDATE public.shop_bkash_checkouts SET order_code = order_number,verified_at = now(),verified_by = agent
    WHERE id = draft.id;
  RETURN order_number;
END;
$$;

COMMIT;
NOTIFY pgrst, 'reload schema';
