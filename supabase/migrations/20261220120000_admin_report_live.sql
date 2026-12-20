-- Live business numbers for Admin → দৈনিক অ্যাপ রিপোর্ট (admin only).
-- Same figures as the chart dashboard: KPIs, 30-day trend and waiting orders (codes only, no customer details).
CREATE OR REPLACE FUNCTION public.admin_report_live()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE kpi jsonb; trend jsonb; pending jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT coalesce(public.has_role(auth.uid(), 'admin'), false) THEN RAISE EXCEPTION 'ADMIN_REQUIRED'; END IF;
 SELECT jsonb_build_object(
  'orders_24h', (SELECT count(*) FROM public.orders WHERE created_at > now() - interval '24 hours'),
  'orders_prev_24h', (SELECT count(*) FROM public.orders WHERE created_at > now() - interval '48 hours' AND created_at <= now() - interval '24 hours'),
  'orders_7d', (SELECT count(*) FROM public.orders WHERE created_at > now() - interval '7 days'),
  'revenue_7d', (SELECT coalesce(sum(total), 0) FROM public.orders WHERE created_at > now() - interval '7 days' AND status <> 'cancelled'),
  'orders_all', (SELECT count(*) FROM public.orders),
  'revenue_all', (SELECT coalesce(sum(total), 0) FROM public.orders WHERE status <> 'cancelled'),
  'days_since_last_order', (SELECT floor(extract(epoch FROM now() - max(created_at)) / 86400)::int FROM public.orders),
  'pending_over_48h', (SELECT count(*) FROM public.orders WHERE status = 'pending' AND created_at < now() - interval '48 hours'),
  'bkash_unverified', (SELECT count(*) FROM public.shop_bkash_checkouts WHERE trx_id IS NOT NULL AND verified_at IS NULL),
  'bookings_24h', (SELECT count(*) FROM public.doctor_bookings WHERE created_at > now() - interval '24 hours'),
  'bookings_waiting', (SELECT count(*) FROM public.doctor_bookings WHERE status NOT IN ('cancelled', 'completed', 'confirmed') OR (status = 'confirmed' AND payment_status NOT IN ('paid', 'free'))),
  'signups_24h', (SELECT count(*) FROM auth.users WHERE created_at > now() - interval '24 hours'),
  'signups_7d', (SELECT count(*) FROM auth.users WHERE created_at > now() - interval '7 days'),
  'users_all', (SELECT count(*) FROM auth.users),
  'products_active', (SELECT count(*) FROM public.products WHERE active),
  'products_out_of_stock', (SELECT count(*) FROM public.products WHERE active AND in_stock = false),
  'push_devices', (SELECT count(*) FROM public.push_devices WHERE enabled),
  'notifications_scheduled', (SELECT count(*) FROM public.notification_messages WHERE published AND (expires_at IS NULL OR expires_at > now())
     AND ((schedule_mode = 'once' AND dispatched_at IS NULL) OR schedule_mode = 'daily')),
  'daily_notifications_on', (SELECT daily_enabled FROM public.notification_settings ORDER BY id LIMIT 1)
 ) INTO kpi;
 WITH d AS (
  SELECT generate_series((now() AT TIME ZONE 'Asia/Dhaka')::date - 29, (now() AT TIME ZONE 'Asia/Dhaka')::date, '1 day')::date AS day
 )
 SELECT jsonb_agg(jsonb_build_object(
   'day', to_char(d.day, 'YYYY-MM-DD'),
   'orders', (SELECT count(*) FROM public.orders o WHERE (o.created_at AT TIME ZONE 'Asia/Dhaka')::date = d.day),
   'signups', (SELECT count(*) FROM auth.users u WHERE (u.created_at AT TIME ZONE 'Asia/Dhaka')::date = d.day),
   'bookings', (SELECT count(*) FROM public.doctor_bookings b WHERE (b.created_at AT TIME ZONE 'Asia/Dhaka')::date = d.day)
  ) ORDER BY d.day) INTO trend FROM d;
 SELECT coalesce(jsonb_agg(jsonb_build_object(
   'code', code,
   'order_date', to_char(created_at AT TIME ZONE 'Asia/Dhaka', 'YYYY-MM-DD'),
   'age_days', floor(extract(epoch FROM now() - created_at) / 86400)::int,
   'payment_method', payment_method,
   'total', total,
   'status', status
  ) ORDER BY created_at), '[]'::jsonb) INTO pending
 FROM public.orders WHERE status IN ('pending', 'confirmed', 'shipped');
 RETURN jsonb_build_object('kpi', kpi, 'trend', coalesce(trend, '[]'::jsonb), 'pending', pending, 'at', now());
END $$;
REVOKE ALL ON FUNCTION public.admin_report_live() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_report_live() TO authenticated;
