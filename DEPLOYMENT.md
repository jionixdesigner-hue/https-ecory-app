# Independent Ecory deployment

Vercel builds this repository using npm and the standard TanStack Start / Nitro Vercel preset. No Lovable runtime, authentication broker, or error reporter is used.

Set production environment variables before deploying:
- VITE_SUPABASE_URL=https://zscgpczuneuqltbrgnck.supabase.co
- VITE_SUPABASE_PUBLISHABLE_KEY: the same project's publishable (or legacy anon) key.

The build rejects a different project URL or a missing key. Never place a secret/service-role key in VITE variables. Server-only features that need SUPABASE_SERVICE_ROLE_KEY require that separate private Vercel environment variable.

The database schema must be installed separately. Configure Supabase Auth URL settings and required email/phone providers for the production domain. Create a new user in this project, then grant the intended admin through user_roles. Old users and content are not imported.

Repository files cannot revoke Lovable account access. In the Lovable project, open Settings > GitHub and disconnect the project repository to end two-way sync. This does not delete the GitHub repository. Keep the Vercel GitHub connection enabled.

Existing APKs require rebuilding with the new Supabase configuration; deploying the website does not replace bundled APK code.
