BEGIN;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS doctor_gateway_provider text NOT NULL DEFAULT 'sslcommerz'
  CHECK (doctor_gateway_provider IN ('sslcommerz', 'bkash'));
ALTER TABLE public.doctor_payment_sessions ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'sslcommerz'
  CHECK (provider IN ('sslcommerz', 'bkash'));
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS shop_bkash_payment_link text NOT NULL DEFAULT ''
  CHECK (shop_bkash_payment_link = '' OR shop_bkash_payment_link ~* '^https://[^/@?#[:space:]]+([/?#][^[:space:]]*)?$');

CREATE OR REPLACE FUNCTION public.request_doctor_bkash_link_booking(
  p_id uuid, p_doctor uuid, p_mode text, p_patient jsonb
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  existing public.doctor_bookings;
  intent public.doctor_booking_intents;
  checkout jsonb;
  payment_url text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_id::text, 0));

  SELECT * INTO existing FROM public.doctor_bookings WHERE id = p_id;
  IF FOUND THEN
    IF existing.user_id <> auth.uid() OR existing.doctor_id <> p_doctor OR existing.consultation_mode <> p_mode THEN
      RAISE EXCEPTION 'Booking reference already used';
    END IF;
    RETURN existing.id;
  END IF;
  IF EXISTS (SELECT 1 FROM public.doctor_booking_intents WHERE id = p_id) THEN
    RAISE EXCEPTION 'Booking reference already used';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.site_settings WHERE id = 1 AND doctor_payment_mode = 'link') THEN
    RAISE EXCEPTION 'Payment link mode is disabled';
  END IF;
  SELECT trim(consultation_payment_url) INTO payment_url
  FROM public.doctors WHERE id = p_doctor;
  IF coalesce(payment_url, '') !~* '^https://[^/@?#[:space:]]+([/?#][^[:space:]]*)?$' THEN
    SELECT doctor_bkash_payment_link INTO payment_url
    FROM public.site_settings WHERE id = 1 AND doctor_payment_mode = 'link';
  END IF;
  IF coalesce(payment_url, '') = '' THEN RAISE EXCEPTION 'Payment link is disabled'; END IF;

  checkout := public.prepare_doctor_checkout(p_id, p_doctor, p_mode, p_patient);
  IF checkout->>'booking_id' IS NOT NULL THEN RETURN (checkout->>'booking_id')::uuid; END IF;

  SELECT * INTO STRICT intent FROM public.doctor_booking_intents WHERE id = p_id;
  INSERT INTO public.doctor_bookings (
    id, user_id, doctor_id, patient_name, phone, patient_age, concern, preferred_date,
    preferred_time, fee, payment_status, address, consultation_mode, bkash_link_booking, manual_payment_url
  ) VALUES (
    intent.id, intent.user_id, intent.doctor_id, trim(intent.patient->>'name'),
    intent.patient->>'phone', nullif(intent.patient->>'age', '')::integer,
    coalesce(intent.patient->>'concern', ''), NULL, NULL, intent.amount,
    'unpaid', trim(intent.patient->>'address'), intent.consultation_mode, true, payment_url
  );
  -- Reuse checkout validation and schedule copying without keeping a gateway checkout open.
  DELETE FROM public.doctor_booking_intents WHERE id = intent.id;
  RETURN intent.id;
END;
$$;
COMMIT;
