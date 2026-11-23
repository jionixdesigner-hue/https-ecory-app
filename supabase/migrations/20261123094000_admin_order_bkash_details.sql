BEGIN;
CREATE OR REPLACE FUNCTION public.admin_order_bkash_details(p_codes text[])
RETURNS TABLE(order_code text, id uuid, trx_id text, amount int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  RETURN QUERY SELECT d.order_code,d.id,d.trx_id,d.amount
  FROM public.shop_bkash_checkouts d
  WHERE d.order_code = ANY(p_codes[1:30]) AND d.trx_id IS NOT NULL AND d.verified_at IS NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_order_bkash_details(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_order_bkash_details(text[]) TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';
