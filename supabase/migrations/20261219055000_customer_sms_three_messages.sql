-- Customer SMS: exactly three messages.
-- 1) order placed, 2) doctor booking received, 3) booking date & time set (confirmed, or rescheduled after confirmation).
-- Links now point to the live app; the origin stays pinned to one allowed value.
alter table public.customer_communication_settings drop constraint if exists customer_communication_settings_app_origin_check;
update public.customer_communication_settings set app_origin = 'https://app.ecorybd.com' where id = 1;
alter table public.customer_communication_settings
  add constraint customer_communication_settings_app_origin_check check (app_origin = 'https://app.ecorybd.com');

create or replace function public.queue_order_customer_sms()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
  raw := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.order_tracking_tokens(order_id, token_hash)
  values (o.id, encode(sha256(convert_to(raw, 'UTF8')), 'hex'))
  on conflict do nothing;
  select coalesce(nullif(app_origin, ''), 'https://app.ecorybd.com') into origin
  from public.customer_communication_settings where id = 1;
  pay := case lower(coalesce(o.payment_method, ''))
    when 'cod' then 'ক্যাশ অন ডেলিভারি'
    when 'bkash' then 'বিকাশ'
    else coalesce(o.payment_method, '')
  end;
  insert into public.customer_sms_queue(dedupe_key, order_id, phone, body)
  values (
    'order:' || o.id, o.id, o.phone,
    'ইকোরি: আপনার অর্ডার ' || o.code || ' গ্রহণ করা হয়েছে। মোট ' || o.total || ' টাকা (' || pay ||
    ')। ট্র্যাক করুন: ' || origin || '/track?code=' || o.code || '&token=' || raw
  )
  on conflict do nothing;
  return null;
end
$$;

create or replace function public.queue_booking_customer_sms()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  dname text;
  origin text;
  msg text;
  dedupe text;
begin
  if not exists (select 1 from public.customer_communication_settings where id = 1 and sms_enabled) then
    return new;
  end if;
  select coalesce(nullif(d.name, ''), nullif(d.name_en, ''), 'ইকোরি ডাক্তার') into dname
  from public.doctors d where d.id = new.doctor_id;
  select coalesce(nullif(app_origin, ''), 'https://app.ecorybd.com') into origin
  from public.customer_communication_settings where id = 1;

  if tg_op = 'INSERT' then
    msg := 'ইকোরি: আপনার অ্যাপয়েন্টমেন্টের অনুরোধ পেয়েছি। ডাক্তার: ' || coalesce(dname, 'ইকোরি ডাক্তার') ||
      '। তারিখ ও সময় ঠিক হলে SMS-এ জানানো হবে। বিস্তারিত: ' || origin || '/doctor-booking/' || new.id;
    dedupe := 'booking:' || new.id || ':received';
  elsif new.status = 'confirmed' and new.preferred_date is not null and new.preferred_time is not null
     and (old.status is distinct from 'confirmed'
          or new.preferred_date is distinct from old.preferred_date
          or new.preferred_time is distinct from old.preferred_time) then
    msg := 'ইকোরি: আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত। ডাক্তার: ' || coalesce(dname, 'ইকোরি ডাক্তার') ||
      '। তারিখ: ' || to_char(new.preferred_date, 'DD-MM-YYYY') ||
      '। সময়: ' || to_char(new.preferred_time, 'HH12:MI AM') ||
      coalesce('। সিরিয়াল: ' || nullif(new.serial_number, ''), '') || '। ' ||
      coalesce(nullif(new.sms_note, '') || ' ', '') ||
      'বিস্তারিত: ' || origin || '/doctor-booking/' || new.id;
    dedupe := 'booking:' || new.id || ':schedule:' || new.preferred_date || ' ' || new.preferred_time;
  else
    return new;
  end if;

  insert into public.customer_sms_queue(dedupe_key, booking_id, phone, body)
  values (dedupe, new.id, new.phone, msg)
  on conflict do nothing;
  return new;
end
$$;

drop trigger if exists ecory_booking_customer_sms on public.doctor_bookings;
create trigger ecory_booking_customer_sms
  after insert or update on public.doctor_bookings
  for each row execute function public.queue_booking_customer_sms();
