-- Customer SMS: sent right away (not on the next minute), shorter and cleaner Bangla text.
-- Same three messages as before: order placed, booking received, booking date & time set.

create or replace function public.bn_digits(t text)
returns text language sql immutable set search_path = '' as $$
  select translate(coalesce(t, ''), '0123456789', '০১২৩৪৫৬৭৮৯')
$$;

create or replace function public.bn_money(amount numeric)
returns text language sql immutable set search_path = '' as $$
  select '৳' || public.bn_digits(to_char(coalesce(amount, 0), 'FM999,999,990'))
$$;

-- "২১ ডিসেম্বর, রবিবার"
create or replace function public.bn_date(d date)
returns text language sql immutable set search_path = '' as $$
  select public.bn_digits(extract(day from d)::int::text) || ' ' ||
    (array['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'])[extract(month from d)::int] ||
    ', ' ||
    (array['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'])[extract(dow from d)::int + 1]
$$;

-- "সন্ধ্যা ৬:৩০"
create or replace function public.bn_time(t time)
returns text language sql immutable set search_path = '' as $$
  select case
      when extract(hour from t) between 4 and 5 then 'ভোর'
      when extract(hour from t) between 6 and 11 then 'সকাল'
      when extract(hour from t) between 12 and 14 then 'দুপুর'
      when extract(hour from t) between 15 and 17 then 'বিকাল'
      when extract(hour from t) between 18 and 19 then 'সন্ধ্যা'
      else 'রাত'
    end || ' ' ||
    public.bn_digits(((extract(hour from t)::int + 11) % 12 + 1)::text || ':' || lpad(extract(minute from t)::int::text, 2, '0'))
$$;

-- First name only, so the SMS stays short and personal.
create or replace function public.sms_first_name(n text)
returns text language sql immutable set search_path = '' as $$
  select coalesce(nullif(left(split_part(btrim(coalesce(n, '')), ' ', 1), 18), ''), 'গ্রাহক')
$$;

create or replace function public.sms_order_text(_name text, _code text, _total numeric, _pay text, _link text)
returns text language sql immutable set search_path = '' as $$
  select 'প্রিয় ' || public.sms_first_name(_name) || ', ইকোরিতে অর্ডারের জন্য ধন্যবাদ।' || E'\n' ||
    'অর্ডার নং: ' || _code || E'\n' ||
    'মোট: ' || public.bn_money(_total) || coalesce(' (' || nullif(_pay, '') || ')', '') || E'\n' ||
    'ট্র্যাক করুন: ' || _link || E'\n' ||
    '— ইকোরি'
$$;

create or replace function public.sms_booking_received_text(_name text, _doctor text, _mode text)
returns text language sql immutable set search_path = '' as $$
  select 'প্রিয় ' || public.sms_first_name(_name) || ', অ্যাপয়েন্টমেন্টের অনুরোধ পেয়েছি।' || E'\n' ||
    'ডাক্তার: ' || _doctor || case _mode when 'phone' then ' (ফোনে পরামর্শ)' when 'in_person' then ' (চেম্বারে)' else '' end || E'\n' ||
    'তারিখ-সময় ঠিক হলেই SMS-এ জানাব।' || E'\n' ||
    '— ইকোরি'
$$;

create or replace function public.sms_booking_confirmed_text(
  _name text, _doctor text, _mode text, _date date, _time time, _serial text, _note text, _helpline text
)
returns text language sql immutable set search_path = '' as $$
  select 'প্রিয় ' || public.sms_first_name(_name) || ', আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে।' || E'\n' ||
    'ডাক্তার: ' || _doctor || case _mode when 'phone' then ' (ফোনে পরামর্শ)' when 'in_person' then ' (চেম্বারে)' else '' end || E'\n' ||
    'তারিখ: ' || public.bn_date(_date) || E'\n' ||
    'সময়: ' || public.bn_time(_time) || coalesce(' · সিরিয়াল ' || public.bn_digits(nullif(btrim(_serial), '')), '') || E'\n' ||
    coalesce(nullif(btrim(_note), '') || E'\n', '') ||
    coalesce('প্রয়োজনে কল করুন: ' || nullif(btrim(_helpline), '') || E'\n', '') ||
    '— ইকোরি'
$$;

-- Ask the sender to go now. Runs after the transaction commits (pg_net is asynchronous);
-- the minute job still picks up anything this misses.
create or replace function public.kick_customer_sms()
returns void language plpgsql security definer set search_path = '' as $$
declare
  s text;
begin
  select decrypted_secret into s from vault.decrypted_secrets where name = 'ecory_notification_cron_secret';
  if s is null then return; end if;
  perform net.http_post(
    url := 'https://zscgpczuneuqltbrgnck.supabase.co/functions/v1/customer-sms',
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', s),
    timeout_milliseconds := 15000
  );
exception when others then
  null; -- never block an order or booking because of SMS
end
$$;
revoke all on function public.kick_customer_sms() from public, anon, authenticated;

create or replace function public.queue_order_customer_sms()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  o public.orders;
  raw text;
  origin text;
  pay text;
begin
  if not exists (select 1 from public.customer_communication_settings where id = 1 and sms_enabled) then
    return null;
  end if;
  select * into o from public.orders where id = new.id;
  if not found then return null; end if;
  -- 24 hex characters (96 bits) keeps the link short.
  raw := left(replace(gen_random_uuid()::text, '-', ''), 24);
  insert into public.order_tracking_tokens(order_id, token_hash)
  values (o.id, encode(sha256(convert_to(raw, 'UTF8')), 'hex'))
  on conflict do nothing;
  if not found then return null; end if;
  select coalesce(nullif(app_origin, ''), 'https://app.ecorybd.com') into origin
  from public.customer_communication_settings where id = 1;
  pay := case lower(coalesce(o.payment_method, ''))
    when 'cod' then 'ক্যাশ অন ডেলিভারি'
    when 'bkash' then 'বিকাশ'
    when 'nagad' then 'নগদ'
    when 'online' then 'অনলাইন পেমেন্ট'
    else coalesce(o.payment_method, '')
  end;
  insert into public.customer_sms_queue(dedupe_key, order_id, phone, body)
  values (
    'order:' || o.id, o.id, o.phone,
    public.sms_order_text(o.customer_name, o.code, o.total, pay, origin || '/track?code=' || o.code || '&token=' || raw)
  )
  on conflict do nothing;
  if found then perform public.kick_customer_sms(); end if;
  return null;
end
$$;

create or replace function public.queue_booking_customer_sms()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  dname text;
  helpline text;
  msg text;
  dedupe text;
begin
  if not exists (select 1 from public.customer_communication_settings where id = 1 and sms_enabled) then
    return new;
  end if;
  select coalesce(nullif(d.name, ''), nullif(d.name_en, ''), 'ইকোরি ডাক্তার') into dname
  from public.doctors d where d.id = new.doctor_id;
  dname := coalesce(dname, 'ইকোরি ডাক্তার');

  if tg_op = 'INSERT' then
    msg := public.sms_booking_received_text(new.patient_name, dname, new.consultation_mode);
    dedupe := 'booking:' || new.id || ':received';
  elsif new.status = 'confirmed' and new.preferred_date is not null and new.preferred_time is not null
     and (old.status is distinct from 'confirmed'
          or new.preferred_date is distinct from old.preferred_date
          or new.preferred_time is distinct from old.preferred_time) then
    select nullif(btrim(support_phone), '') into helpline from public.site_settings where id = 1;
    msg := public.sms_booking_confirmed_text(
      new.patient_name, dname, new.consultation_mode, new.preferred_date, new.preferred_time,
      new.serial_number, new.sms_note, helpline
    );
    dedupe := 'booking:' || new.id || ':schedule:' || new.preferred_date || ' ' || new.preferred_time;
  else
    return new;
  end if;

  insert into public.customer_sms_queue(dedupe_key, booking_id, phone, body)
  values (dedupe, new.id, new.phone, msg)
  on conflict do nothing;
  if found then perform public.kick_customer_sms(); end if;
  return new;
end
$$;

-- Shorter links: accept 24–64 character tokens (older SMS links keep working).
create or replace function public.track_order_token(_code text, _token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  if length(coalesce(_token, '')) not between 24 and 64 then return null; end if;
  select x.* into o from public.orders x join public.order_tracking_tokens t on t.order_id = x.id
  where x.code = upper(trim(_code))
    and t.token_hash = encode(sha256(convert_to(_token, 'UTF8')), 'hex')
    and t.expires_at > now();
  if not found then return null; end if;
  return public.track_order_details(o.code, o.phone);
end
$$;
revoke all on function public.track_order_token(text, text) from public;
grant execute on function public.track_order_token(text, text) to anon, authenticated;

-- Admin preview of the three messages with sample values.
create or replace function public.customer_sms_samples()
returns table(kind text, body text)
language plpgsql stable security definer set search_path = '' as $$
declare helpline text;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admin access required'; end if;
  select nullif(btrim(support_phone), '') into helpline from public.site_settings where id = 1;
  return query values
    ('order', public.sms_order_text('রহিম উদ্দিন', 'EC2612191234', 1250, 'ক্যাশ অন ডেলিভারি',
      'https://app.ecorybd.com/track?code=EC2612191234&token=' || repeat('a', 24))),
    ('booking_received', public.sms_booking_received_text('রহিম উদ্দিন', 'মুফতি জসিম উদ্দিন', 'phone')),
    ('booking_confirmed', public.sms_booking_confirmed_text('রহিম উদ্দিন', 'মুফতি জসিম উদ্দিন', 'phone',
      (now() at time zone 'Asia/Dhaka')::date + 2, '18:30', '12', '', helpline));
end
$$;
revoke all on function public.customer_sms_samples() from public, anon;
grant execute on function public.customer_sms_samples() to authenticated;
