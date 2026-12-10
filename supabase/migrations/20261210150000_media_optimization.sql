-- Light WebP copies of oversized catalog images.
-- public.queue_media_optimization() queues referenced JPEG/PNG files over 150 KB and starts
-- the optimize-media edge function; public.apply_media_optimization() swaps the old signed
-- URLs for the light copies. Originals stay in storage. The run key is stored in Vault as
-- "optimize_media_key" (created once by hand, not in this file).

create table if not exists public.media_optimization_jobs (
  name text primary key,
  target_width int not null,
  old_kb int,
  new_name text,
  new_url text,
  new_kb int,
  status text not null default 'pending',
  error text,
  updated_at timestamptz not null default now()
);
alter table public.media_optimization_jobs enable row level security;
revoke all on public.media_optimization_jobs from anon, authenticated;

create schema if not exists backup;
revoke all on schema backup from anon, authenticated;

create or replace function public.media_url_columns()
returns table(tbl text, col text, is_json boolean, width int)
language sql stable set search_path = public as $$
  select c.table_name::text, c.column_name::text, c.data_type in ('jsonb','json'), w.width
  from (values
    ('products','image',900),('products','gallery',900),('products','variants',900),
    ('banners','image',1400),('banners','image_en',1400),('posts','image',1000),
    ('reviews','media_url',900),('certifications','image',900),('offers','image',900),
    ('doctors','photo',700),('doctors','certification_image',700),('doctors','profile_reviews',700),('doctors','profile_clips',700),
    ('app_ui_settings','icons',400),('app_ui_settings','entry_offer',900),('app_ui_settings','shortcuts',400),
    ('categories','icon',256),('site_settings','banner_image',1000),('site_settings','home_sections',1000),
    ('spin_campaigns','config',600)
  ) w(t,cname,width)
  join information_schema.columns c on c.table_schema='public' and c.table_name=w.t and c.column_name=w.cname;
$$;

create or replace function public.queue_media_optimization()
returns int language plpgsql security definer set search_path = public, extensions as $$
declare r record; added int := 0; n int; key text;
begin
  for r in select * from public.media_url_columns() loop
    execute format($q$
      insert into public.media_optimization_jobs(name, target_width, old_kb)
      select o.name, %s, (o.metadata->>'size')::bigint/1024
      from storage.objects o
      where o.bucket_id='media' and o.metadata->>'mimetype' in ('image/png','image/jpeg')
        and (o.metadata->>'size')::bigint > 150*1024
        and o.name not like 'optimized/%%'
        and exists (select 1 from public.%I t where t.%I::text like '%%'||o.name||'%%')
      on conflict (name) do update set target_width = greatest(media_optimization_jobs.target_width, excluded.target_width)
        where media_optimization_jobs.status <> 'done'
    $q$, r.width, r.tbl, r.col);
    get diagnostics n = row_count; added := added + n;
  end loop;
  if exists (select 1 from public.media_optimization_jobs where status='pending') then
    select decrypted_secret into key from vault.decrypted_secrets where name='optimize_media_key';
    perform net.http_post(
      url := 'https://zscgpczuneuqltbrgnck.supabase.co/functions/v1/optimize-media',
      headers := jsonb_build_object('x-run-key', key, 'Content-Type','application/json'),
      body := '{}'::jsonb, timeout_milliseconds := 60000);
  end if;
  return added;
end $$;

create or replace function public.apply_media_optimization()
returns int language plpgsql security definer set search_path = public as $$
declare r record; j record; total int := 0; n int; pat text;
begin
  for j in select name, new_url from public.media_optimization_jobs where status='done' and new_url is not null loop
    pat := 'https?://[^"\s]*?/storage/v1/object/(sign|public|authenticated)/media/'
           || regexp_replace(j.name, '([.^$*+?()\[\]{}|\\/])', '\\\1', 'g')
           || '(\?token=[A-Za-z0-9._\-]+)?';
    for r in select * from public.media_url_columns() loop
      if r.is_json then
        execute format('update public.%I set %I = regexp_replace(%I::text, $1, $2, ''g'')::jsonb where %I::text like ''%%''||$3||''%%''', r.tbl, r.col, r.col, r.col)
          using pat, j.new_url, j.name;
      else
        execute format('update public.%I set %I = regexp_replace(%I::text, $1, $2, ''g'') where %I::text like ''%%''||$3||''%%''', r.tbl, r.col, r.col, r.col)
          using pat, j.new_url, j.name;
      end if;
      get diagnostics n = row_count; total := total + n;
    end loop;
  end loop;
  return total;
end $$;

create or replace function public.optimize_media_key_matches(k text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'optimize_media_key' and decrypted_secret = k);
$$;

revoke all on function public.media_url_columns() from public, anon, authenticated;
revoke all on function public.queue_media_optimization() from public, anon, authenticated;
revoke all on function public.apply_media_optimization() from public, anon, authenticated;
revoke all on function public.optimize_media_key_matches(text) from public, anon, authenticated;
grant execute on function public.optimize_media_key_matches(text) to service_role;
