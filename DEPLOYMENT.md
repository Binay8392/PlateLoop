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

## Six-digit email verification

Enable Email and Confirm email under Authentication → Providers → Email. Set email OTP length to 6 digits and choose a short email OTP expiry such as 600 seconds. Keep Supabase rate limits enabled. The 60-second resend countdown is a UI convenience. Only Supabase issues and validates codes, enforces expiry and establishes sessions.

In Authentication → Emails → Templates, set the following message bodies. Back up any custom templates first. Changes apply across the Supabase project. Keep the double braces and the period before Token. Remove the old confirmation link if you want code-only emails.

### Confirm signup
```html
<h2>Confirm your Replate account</h2>
<p>Enter this code on the registration screen.</p>
<p style="font-size:28px;letter-spacing:4px"><strong>{{ .Token }}</strong></p>
<p>Never share this code. If you did not register, ignore this email.</p>
```

### Magic Link
```html
<h2>Sign in to Replate</h2>
<p>Enter this code on the sign-in screen.</p>
<p style="font-size:28px;letter-spacing:4px"><strong>{{ .Token }}</strong></p>
<p>Never share this code. If you did not request it, ignore this email.</p>
```

### Reset Password
```html
<h2>Reset your Replate password</h2>
<p>Enter this code on the recovery screen before choosing a new password.</p>
<p style="font-size:28px;letter-spacing:4px"><strong>{{ .Token }}</strong></p>
<p>Never share this code. If you did not request a reset, ignore this email.</p>
```

Configure custom SMTP for non-team recipients. Preserve the approved /login and /reset redirects for any remaining link-based templates. Test with a controlled inbox in staging. Register, confirm, sign out, sign in with an email code, sign out and reset the password. Check that only the newest code works, expired codes fail and successful recovery opens the password form. Passwordless login is restricted to existing accounts. Email OTP is an alternative login method, not a second factor.
