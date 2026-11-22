-- Ecory-owned Supabase. The scheduler secret is generated privately in Vault.
-- daily-notifications authenticates admin JWTs or the Vault secret verifier.
-- This job checks due messages; notification_settings.daily_enabled controls dispatch.
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM vault.decrypted_secrets WHERE name='ecory_notification_cron_secret' AND length(decrypted_secret)>=32) THEN
  RAISE EXCEPTION 'Configure ecory_notification_cron_secret in Vault and its SHA-256 verifier in daily-notifications before scheduling.';
 END IF;
END $$;
SELECT cron.schedule('ecory-notification-queue','* * * * *', $job$
 SELECT net.http_post(
  url:='https://zscgpczuneuqltbrgnck.supabase.co/functions/v1/daily-notifications',
  headers:=jsonb_build_object('Content-Type','application/json','x-cron-secret',
   (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name='ecory_notification_cron_secret')),
  body:='{}'::jsonb,timeout_milliseconds:=55000
 );
$job$);
SELECT jobname,schedule,active FROM cron.job WHERE jobname='ecory-notification-queue';
