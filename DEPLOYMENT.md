# Staging and preview runbook

1. Use an isolated Supabase project. Back up existing data and inspect migration history, roles, triggers and RLS. Resolve legacy ownership issues listed in DATABASE_SCHEMA.md. Enable pg_cron before migrating if available. For a new local stack run supabase init if no local config exists, then supabase start. On a linked staging project review supabase migration list and supabase db push --dry-run before applying pending SQL with supabase db push. Do not reset a populated database.
2. Verify the private rescue-images bucket, notifications and food_listings publication membership, and one replate-windows job. If pg_cron was unavailable, schedule select public.check_windows() as a trusted operator every minute. Never expose this job to a browser.
3. Enable email confirmation and configure SMTP, site URL and permitted redirects including the exact preview /reset route. Review signup rate limits and abuse controls. Create test accounts. After verifying an administrator identity, use a privileged SQL session and the actual UUID in both statements.

```sql
begin;
update public.profiles set role='ADMIN' where id='<reviewed UUID>';
insert into public.admin_grants(member) values('<reviewed UUID>');
commit;
```

4. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (publishable key only) in .env.local or Vercel Preview scope. Set VITE_OSRM_URL only for a trusted OSRM service with adequate quotas. Use a compliant tile provider for production volume.
5. Optionally deploy supabase functions deploy assistant. Configure GEMINI_API_KEY, GEMINI_MODEL and APP_ORIGIN via Supabase function secrets. The function uses injected SUPABASE_URL and SUPABASE_ANON_KEY. Check JWT compatibility, CORS and quota responses. Avoid secrets in command history.
6. In Vercel use the plateloop project, Vite preset, Node 24, npm ci, npm run build and dist. vercel.json provides SPA rewrites. Select a feature preview and leave production settings alone. Unset or invalid client credentials disable sign-in. Never reuse a production database for a preview.
7. Test email links, role denial, photo upload, NGO approval, two independent claims, QR capture on HTTPS, release and expiry, delivery inspection, notification delivery and report exports. Check data access with anonymous and unrelated authenticated clients. Check mobile install and offline behavior. Retain the last known good preview, backing up staging before every upgrade. Roll back frontend and database changes separately. Never restore permissive policies.
