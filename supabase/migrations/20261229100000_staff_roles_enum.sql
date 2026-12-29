-- Staff roles for the admin panel's Users section.
-- Kept in its own migration: new enum values cannot be used in the same transaction.
alter type public.app_role add value if not exists 'order_manager';
alter type public.app_role add value if not exists 'content_editor';
alter type public.app_role add value if not exists 'viewer';
