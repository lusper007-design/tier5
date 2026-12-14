# Tier 5 annual proposals

## Existing GHL Cloud project

Use the Cloud database already attached to Tier 5 in GoHighLevel AI Studio. The application uses the generated GHL clients for authentication, PostgreSQL and private Storage. Keep the existing project URL and keys. No additional database, account migration or external project is needed. GitHub synchronisation alone does not confirm a database change.

## Release order

1. Preserve any existing submissions and files before restarting a running server. The old in-memory data and anonymous browser drafts are not migrated. The new draft key is specific to the authenticated account.
2. Apply `supabase/migrations/20261214000100_tier5_annual.sql` once in the target environment before deploying the app. Run the read-only checks in `docs/ghl-cloud-check.sql` against that same database. Confirm the private tier5-plans bucket, the 10 MB upload limit, and the tier5_proposals table. Check that existing Storage policies do not grant broad public access to this bucket.
3. Confirm the hosting environment provides SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and server-only SUPABASE_SERVICE_ROLE_KEY. The browser uses VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Verify email confirmation is required, the site URL is correct and the /verify-email callback is allowed. Provision administrator accounts through the authentication provider. Rotate legacy administrator credentials and revoke old sessions before release.
4. Give all accounts representing the same union or mission the same stable, server-managed app_metadata.tier5_partner_id. The database also enforces unique normalised names. Without a partner ID, an ordinary account can submit only once, but different accounts with different aliases cannot be matched reliably. The programme year does not reset eligibility.
5. The configured superadmin and users with app_metadata.tier5_reviewer set to boolean true can see and review all proposals. Grant this only to authorised global reviewers. User administration is limited to the configured superadmin and accounts with app_metadata.tier5_admin set to true. These permissions are separate. Use trusted administration tools to manage these values.
6. Route both HTTPS hosts to the application. The server redirects GET and HEAD requests from impact360.fsvlc.org to tier5.fsvlc.org. DNS and certificates are managed by the host. Test the new hostname directly first. Verify hosting limits for upload requests, browser geolocation permissions and existing CRM contact tracking before collecting real data.

## Acceptance checks

Run `bun install --frozen-lockfile`, `bun test tests/annual.test.ts`, `bun run tsc --noEmit` and `bun run build`. In staging, use test accounts and synthetic data.

- Open both application entry points while signed out, unconfirmed and confirmed. Confirm a URL parameter alone cannot unlock a form.
- Check English and French, all six acknowledgements, the year selector and both date pickers. A single annual cost must be recorded only in the selected programme year. Leave the three-year coaching framework unchanged.
- Upload a real plan. Try denied location access, a map click, dragging a pin and manual coordinates. Add two communities and remove one. Each remaining community must have its own assessment.
- Confirm step 5 and Enter never submit. Check all responses at step 7, edit and confirm. Open the Word and PDF copies. Compare the original plan with a downloaded copy.
- Try simultaneous submissions from accounts for the same partner. Check that only one record exists and that unrelated applicants cannot read it. Review the proposal and confirm its status survives a server restart.
- Confirm the previous hostname redirects, including the path and query string. Verify the applicant receives email on the production callback domain.

Other field operations, surveys and reminders retain their existing storage and integration behaviour. This release covers annual proposal intake, review, storage and export.
