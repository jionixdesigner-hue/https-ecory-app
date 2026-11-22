BEGIN;

ALTER TABLE public.doctor_bookings
  ADD COLUMN IF NOT EXISTS bkash_link_booking boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS bkash_submitted_trx text;
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS doctor_bkash_payment_link text NOT NULL DEFAULT ''
  CHECK (doctor_bkash_payment_link = '' OR doctor_bkash_payment_link ~ '^https://shop[.]bkash[.]com/[A-Za-z0-9._/-]+([?][A-Za-z0-9._~%=&+-]+)?$');

UPDATE public.site_settings
SET doctor_bkash_payment_link = 'https://shop.bkash.com/borno-shikha01896462929/paymentlink',
    payments = jsonb_set(payments, '{bkash}', 'true'::jsonb)
WHERE id = 1 AND doctor_bkash_payment_link = '';

CREATE TABLE public.doctor_bkash_receipts (
  booking_id uuid PRIMARY KEY REFERENCES public.doctor_bookings(id),
  transaction_id text NOT NULL UNIQUE CHECK (transaction_id ~ '^[A-Z0-9]{8,30}$'),
  verified_by uuid NOT NULL REFERENCES auth.users(id),
  verified_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.doctor_bkash_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.doctor_bkash_receipts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.doctor_bkash_receipts TO authenticated;
CREATE POLICY "Admins read doctor bKash receipts" ON public.doctor_bkash_receipts
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE FUNCTION public.guard_doctor_bkash_link_receipt()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.bkash_link_booking IS DISTINCT FROM OLD.bkash_link_booking THEN
    RAISE EXCEPTION 'Cannot change the payment workflow of an existing booking';
  END IF;
  IF OLD.bkash_link_booking AND (
    NEW.fee IS DISTINCT FROM OLD.fee OR
    (NEW.payment_status IS DISTINCT FROM OLD.payment_status AND (
      NEW.payment_status <> 'paid' OR NOT EXISTS (
        SELECT 1 FROM public.doctor_bkash_receipts WHERE booking_id = OLD.id
      )
    ))
  ) THEN RAISE EXCEPTION 'Verify the bKash receipt before marking this booking paid'; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_doctor_bkash_link_receipt() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER ecory_guard_doctor_bkash_link_receipt
  BEFORE UPDATE ON public.doctor_bookings FOR EACH ROW
  EXECUTE FUNCTION public.guard_doctor_bkash_link_receipt();

CREATE FUNCTION public.request_doctor_bkash_link_booking(
  p_id uuid, p_doctor uuid, p_mode text, p_patient jsonb
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  existing public.doctor_bookings;
  intent public.doctor_booking_intents;
  checkout jsonb;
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
  IF NOT EXISTS (
    SELECT 1 FROM public.site_settings WHERE id = 1 AND payments->'bkash' = 'true'::jsonb AND doctor_bkash_payment_link <> ''
  ) THEN RAISE EXCEPTION 'bKash is disabled'; END IF;

  checkout := public.prepare_doctor_checkout(p_id, p_doctor, p_mode, p_patient);
  IF checkout->>'booking_id' IS NOT NULL THEN RETURN (checkout->>'booking_id')::uuid; END IF;

  SELECT * INTO STRICT intent FROM public.doctor_booking_intents WHERE id = p_id;
  INSERT INTO public.doctor_bookings (
    id, user_id, doctor_id, patient_name, phone, patient_age, concern, preferred_date,
    preferred_time, fee, payment_status, address, consultation_mode, bkash_link_booking
  ) VALUES (
    intent.id, intent.user_id, intent.doctor_id, trim(intent.patient->>'name'),
    intent.patient->>'phone', nullif(intent.patient->>'age', '')::integer,
    coalesce(intent.patient->>'concern', ''), NULL, NULL, intent.amount,
    'unpaid', trim(intent.patient->>'address'), intent.consultation_mode, true
  );
  -- Reuse checkout validation and schedule copying without keeping a gateway checkout open.
  DELETE FROM public.doctor_booking_intents WHERE id = intent.id;
  RETURN intent.id;
END;
$$;
REVOKE ALL ON FUNCTION public.request_doctor_bkash_link_booking(uuid, uuid, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_doctor_bkash_link_booking(uuid, uuid, text, jsonb) TO authenticated;

CREATE FUNCTION public.submit_doctor_bkash_link_transaction(p_booking uuid, p_trx text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE trx text := upper(trim(p_trx));
BEGIN
  IF trx IS NULL OR trx !~ '^[A-Z0-9]{8,30}$' THEN RAISE EXCEPTION 'Enter a valid bKash TrxID'; END IF;
  UPDATE public.doctor_bookings SET bkash_submitted_trx = trx
  WHERE id = p_booking AND user_id = auth.uid() AND bkash_link_booking
    AND payment_status = 'unpaid' AND status <> 'cancelled';
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking cannot accept a TrxID'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.submit_doctor_bkash_link_transaction(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_doctor_bkash_link_transaction(uuid, text) TO authenticated;

CREATE FUNCTION public.verify_doctor_bkash_link_payment(p_booking uuid, p_trx text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  booking public.doctor_bookings;
  trx text := upper(trim(p_trx));
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(), 'admin'), false) THEN
    RAISE EXCEPTION 'Only an admin can verify payments';
  END IF;
  IF trx IS NULL OR trx !~ '^[A-Z0-9]{8,30}$' THEN RAISE EXCEPTION 'Enter a valid bKash TrxID'; END IF;
  SELECT * INTO booking FROM public.doctor_bookings WHERE id = p_booking FOR UPDATE;
  IF NOT FOUND OR NOT booking.bkash_link_booking OR booking.status = 'cancelled' THEN
    RAISE EXCEPTION 'Booking cannot be verified';
  END IF;
  IF booking.payment_status = 'paid' AND EXISTS (
    SELECT 1 FROM public.doctor_bkash_receipts WHERE booking_id = p_booking AND transaction_id = trx
  ) THEN RETURN; END IF;
  IF booking.payment_status <> 'unpaid' OR coalesce(booking.fee, 0) <= 0 THEN
    RAISE EXCEPTION 'Booking cannot be verified';
  END IF;
  INSERT INTO public.doctor_bkash_receipts (booking_id, transaction_id, verified_by)
  VALUES (p_booking, trx, auth.uid())
  ON CONFLICT (transaction_id) DO NOTHING;
  IF NOT FOUND THEN RAISE EXCEPTION 'TrxID already used'; END IF;
  UPDATE public.doctor_bookings SET payment_status = 'paid' WHERE id = p_booking;
END;
$$;
REVOKE ALL ON FUNCTION public.verify_doctor_bkash_link_payment(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_doctor_bkash_link_payment(uuid, text) TO authenticated;

COMMIT;
