BEGIN;

CREATE FUNCTION public.list_shop_bkash_payment_progress(p_state text, p_offset int DEFAULT 0)
RETURNS TABLE (id uuid, amount int, trx_id text, customer text, phone text,
  created_at timestamptz, order_code text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  RETURN QUERY SELECT d.id,d.amount,d.trx_id,d.checkout->>'name',d.checkout->>'phone',
    d.created_at,d.order_code
    FROM public.shop_bkash_checkouts d
    WHERE CASE p_state
      WHEN 'started' THEN d.submitted_at IS NULL AND d.verified_at IS NULL
      WHEN 'submitted' THEN d.submitted_at IS NOT NULL AND d.verified_at IS NULL
      WHEN 'paid' THEN d.verified_at IS NOT NULL
      ELSE false END
    ORDER BY d.created_at DESC,d.id LIMIT 21 OFFSET greatest(0,p_offset);
END;
$$;

CREATE FUNCTION public.list_doctor_gateway_payment_progress(p_offset int DEFAULT 0)
RETURNS TABLE (id uuid, doctor_id uuid, amount int, patient_name text, phone text,
  method text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'Admin access required'; END IF;
  RETURN QUERY SELECT s.id,i.doctor_id,s.amount,i.patient->>'name',i.patient->>'phone',
    s.method,s.created_at
    FROM public.doctor_payment_sessions s JOIN public.doctor_booking_intents i ON i.id=s.intent_id
    WHERE i.booking_id IS NULL AND s.status <> 'paid' AND s.gateway_url IS NOT NULL
    ORDER BY s.created_at DESC,s.id LIMIT 21 OFFSET greatest(0,p_offset);
END;
$$;

REVOKE ALL ON FUNCTION public.list_shop_bkash_payment_progress(text,int),
  public.list_doctor_gateway_payment_progress(int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_shop_bkash_payment_progress(text,int),
  public.list_doctor_gateway_payment_progress(int) TO authenticated;

COMMIT;
NOTIFY pgrst, 'reload schema';
