-- Admin panel "Users" section: staff roles and what each one may do.
--
-- Roles (public.app_role):
--   admin          everything, and the only role that can add or change staff
--   order_manager  reads everything; changes orders, customer requests, payments and doctor bookings
--   content_editor reads everything; changes products, categories, offers, banners, promos, spin,
--                  notifications, posts, reviews, certificates, doctors, outlets and app menus
--   viewer         reads everything; changes nothing
--
-- Existing admin-only policies and checks stay exactly as they were. This migration only adds
-- parallel "staff:" policies and widens the admin RPC checks through public.staff_can(), so an
-- admin keeps every right it had before.

-- 1. Who added a staff member and when
alter table public.user_roles add column if not exists created_at timestamptz not null default now();
alter table public.user_roles add column if not exists added_by uuid references auth.users(id) on delete set null;

-- 2. One permission check for every staff role
create or replace function public.staff_can(_uid uuid, _area text, _write boolean default false)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select _uid is not null and exists (
    select 1
    from public.user_roles r
    where r.user_id = _uid
      and (
        r.role = 'admin'
        or (not coalesce(_write, false) and r.role in ('order_manager', 'content_editor', 'viewer'))
        or (coalesce(_write, false) and r.role = 'order_manager' and _area = 'orders')
        or (coalesce(_write, false) and r.role = 'content_editor' and _area = 'content')
      )
  )
$$;
revoke all on function public.staff_can(uuid, text, boolean) from public;
grant execute on function public.staff_can(uuid, text, boolean) to anon, authenticated, service_role;

-- 3. Mirror every admin policy as a staff policy for the table's area.
--    Reads go to every staff role; writes only to the role that owns the area.
--    Settings tables (site settings, branding, release, SMS settings, logs) stay admin-only for writes.
do $$
declare
  p record;
  area text;
  q text;
  c text;
  nm text;
  rx constant text := 'has_role\((.*?), ''admin''::app_role\)';
begin
  for p in
    select schemaname, tablename, policyname, cmd, qual, with_check
    from pg_policies
    where (coalesce(qual, '') ilike '%has_role%' or coalesce(with_check, '') ilike '%has_role%')
      and policyname not like 'staff:%'
  loop
    area := case
      when p.tablename in ('orders', 'order_events', 'customer_requests', 'customer_sms_queue',
                           'bkash_payment_reports', 'doctor_bookings', 'doctor_booking_events',
                           'doctor_bkash_receipts') then 'orders'
      when p.tablename in ('banners', 'categories', 'certifications', 'doctors', 'notification_messages',
                           'notification_settings', 'offers', 'outlets', 'posts', 'products', 'promo_codes',
                           'reviews', 'spin_campaigns', 'app_ui_settings', 'guest_spin_awards',
                           'spin_awards', 'objects') then 'content'
      else 'settings'
    end;

    if p.cmd in ('SELECT', 'ALL') then
      q := regexp_replace(coalesce(p.qual, 'true'), rx, format('staff_can(\1, %L, false)', area), 'g');
      nm := left('staff: ' || p.policyname || ' (read)', 63);
      execute format('drop policy if exists %I on %I.%I', nm, p.schemaname, p.tablename);
      execute format('create policy %I on %I.%I as permissive for select to authenticated using (%s)',
                     nm, p.schemaname, p.tablename, q);
    end if;

    if p.cmd in ('ALL', 'INSERT', 'UPDATE', 'DELETE') and area <> 'settings' then
      q := case when p.qual is null then null
                else regexp_replace(p.qual, rx, format('staff_can(\1, %L, true)', area), 'g') end;
      c := case when p.with_check is null then null
                else regexp_replace(p.with_check, rx, format('staff_can(\1, %L, true)', area), 'g') end;
      nm := left('staff: ' || p.policyname || ' (write)', 63);
      execute format('drop policy if exists %I on %I.%I', nm, p.schemaname, p.tablename);
      execute format('create policy %I on %I.%I as permissive for %s to authenticated %s %s',
                     nm, p.schemaname, p.tablename, p.cmd,
                     case when q is not null then format('using (%s)', q) else '' end,
                     case when c is not null then format('with check (%s)', c) else '' end);
    end if;
  end loop;
end $$;

-- 4. Admin RPCs: same functions, staff check instead of admin-only check
do $$
declare
  f record;
  def text;
  area text;
  w boolean;
begin
  for f in
    select p.oid, p.proname
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prokind = 'f' and p.proname <> 'has_role'
      and p.prosrc ilike '%has_role%'
  loop
    area := null;
    w := null;
    select m.a, m.wr into area, w
    from (values
      ('admin_business_report', 'report', false),
      ('admin_customer_product_reviews', 'content', false),
      ('admin_customers', 'orders', false),
      ('admin_order_bkash_details', 'orders', false),
      ('admin_report_live', 'report', false),
      ('admin_spin_dashboard', 'content', false),
      ('admin_spin_participants', 'content', false),
      ('admin_translation_claim', 'content', true),
      ('approve_shop_bkash_checkout', 'orders', true),
      ('customer_sms_samples', 'orders', false),
      ('list_doctor_gateway_payment_progress', 'orders', false),
      ('list_shop_bkash_for_verification', 'orders', false),
      ('list_shop_bkash_payment_progress', 'orders', false),
      ('manage_customer_product_review', 'content', true),
      ('save_spin_campaign', 'content', true),
      ('verify_doctor_bkash_link_payment', 'orders', true)
    ) as m(n, a, wr)
    where m.n = f.proname;

    if area is null then
      raise notice 'staff roles: % left admin-only', f.proname;
      continue;
    end if;

    def := pg_get_functiondef(f.oid);
    def := regexp_replace(
      def,
      'public\.has_role\(\s*([a-z_.()]+)\s*,\s*''admin''(::app_role)?\s*\)',
      format('public.staff_can(\1, %L, %s)', area, case when w then 'true' else 'false' end),
      'g'
    );
    execute def;
  end loop;
end $$;

-- 5. Staff management (admin only)
create or replace function public.my_staff_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select r.role::text
  from public.user_roles r
  where r.user_id = auth.uid()
    and r.role in ('admin', 'order_manager', 'content_editor', 'viewer')
  order by case r.role when 'admin' then 1 when 'order_manager' then 2 when 'content_editor' then 3 else 4 end
  limit 1
$$;
revoke all on function public.my_staff_role() from public;
grant execute on function public.my_staff_role() to authenticated;

create or replace function public.admin_staff_list()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not coalesce(public.has_role(auth.uid(), 'admin'), false) then
    raise exception 'ADMIN_REQUIRED';
  end if;
  return coalesce((
    select jsonb_agg(x.row order by x.rank, x.added_at)
    from (
      select
        case r.role when 'admin' then 1 when 'order_manager' then 2 when 'content_editor' then 3 else 4 end as rank,
        r.created_at as added_at,
        jsonb_build_object(
          'user_id', u.id,
          'email', u.email,
          'phone', coalesce(nullif(u.phone, ''), nullif(pr.phone, '')),
          'name', coalesce(nullif(trim(pr.full_name), ''), nullif(trim(u.raw_user_meta_data ->> 'full_name'), '')),
          'role', r.role,
          'added_at', r.created_at,
          'added_by', ab.email,
          'last_sign_in_at', u.last_sign_in_at,
          'is_me', u.id = auth.uid()
        ) as row
      from public.user_roles r
      join auth.users u on u.id = r.user_id
      left join public.profiles pr on pr.id = u.id
      left join auth.users ab on ab.id = r.added_by
      where r.role in ('admin', 'order_manager', 'content_editor', 'viewer')
    ) x
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.admin_staff_list() from public;
grant execute on function public.admin_staff_list() to authenticated;

create or replace function public.admin_set_staff_role(_identifier text, _role text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  ident text := lower(trim(coalesce(_identifier, '')));
  digits text;
  uid uuid;
  target public.app_role;
begin
  if auth.uid() is null or not coalesce(public.has_role(auth.uid(), 'admin'), false) then
    raise exception 'ADMIN_REQUIRED';
  end if;
  if _role not in ('admin', 'order_manager', 'content_editor', 'viewer') then
    raise exception 'INVALID_ROLE';
  end if;
  target := _role::public.app_role;

  if ident ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select id into uid from auth.users where id = ident::uuid;
  elsif position('@' in ident) > 0 then
    select id into uid from auth.users where lower(email) = ident limit 1;
  else
    digits := regexp_replace(translate(ident, '০১২৩৪৫৬৭৮৯', '0123456789'), '[^0-9]', '', 'g');
    if digits ~ '^01[3-9][0-9]{8}$' then
      digits := '88' || digits;
    end if;
    if digits ~ '^8801[3-9][0-9]{8}$' then
      select u.id into uid
      from auth.users u
      left join public.profiles pr on pr.id = u.id
      where regexp_replace(coalesce(u.phone, ''), '[^0-9]', '', 'g') = digits
         or '88' || regexp_replace(coalesce(pr.phone, ''), '[^0-9]', '', 'g') = digits
      order by u.last_sign_in_at desc nulls last
      limit 1;
    end if;
  end if;

  if uid is null then
    raise exception 'USER_NOT_FOUND';
  end if;

  if target <> 'admin'
     and exists (select 1 from public.user_roles where user_id = uid and role = 'admin')
     and (select count(*) from public.user_roles where role = 'admin') <= 1 then
    raise exception 'LAST_ADMIN';
  end if;

  delete from public.user_roles
  where user_id = uid
    and role in ('admin', 'order_manager', 'content_editor', 'viewer')
    and role <> target;
  insert into public.user_roles (user_id, role, added_by)
  values (uid, target, auth.uid())
  on conflict (user_id, role) do nothing;

  insert into public.audit_log (actor, table_name, row_id, action, changes)
  values (auth.uid(), 'user_roles', uid::text, 'staff_role_set', jsonb_build_object('role', _role));

  return jsonb_build_object('user_id', uid, 'role', _role);
end;
$$;
revoke all on function public.admin_set_staff_role(text, text) from public;
grant execute on function public.admin_set_staff_role(text, text) to authenticated;

create or replace function public.admin_remove_staff(_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not coalesce(public.has_role(auth.uid(), 'admin'), false) then
    raise exception 'ADMIN_REQUIRED';
  end if;
  if exists (select 1 from public.user_roles where user_id = _user_id and role = 'admin')
     and (select count(*) from public.user_roles where role = 'admin') <= 1 then
    raise exception 'LAST_ADMIN';
  end if;
  delete from public.user_roles
  where user_id = _user_id
    and role in ('admin', 'order_manager', 'content_editor', 'viewer');
  insert into public.audit_log (actor, table_name, row_id, action, changes)
  values (auth.uid(), 'user_roles', _user_id::text, 'staff_removed', '{}'::jsonb);
end;
$$;
revoke all on function public.admin_remove_staff(uuid) from public;
grant execute on function public.admin_remove_staff(uuid) to authenticated;
