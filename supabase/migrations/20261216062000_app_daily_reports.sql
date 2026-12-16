-- Daily app report shown inside Admin → রিপোর্ট → দৈনিক অ্যাপ রিপোর্ট.
-- One row per day, written by the daily health-check run; admins can only read.
create table if not exists public.app_daily_reports (
  id uuid primary key default gen_random_uuid(),
  report_date date not null unique,
  status text not null default 'warn' check (status in ('ok','warn','urgent')),
  summary text not null default '',
  findings jsonb not null default '[]'::jsonb,
  checks jsonb not null default '[]'::jsonb,
  business jsonb not null default '{}'::jsonb,
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.app_daily_reports is 'One row per day written by the daily health-check run; shown in Admin → রিপোর্ট → দৈনিক অ্যাপ রিপোর্ট. Admin read only.';
alter table public.app_daily_reports enable row level security;
drop policy if exists "admins read daily reports" on public.app_daily_reports;
create policy "admins read daily reports" on public.app_daily_reports
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
revoke all on public.app_daily_reports from anon;
grant select on public.app_daily_reports to authenticated;
