-- Read-only rollout checks for the existing GHL Cloud project.
-- Expect true for each column after the migration. No applicant data is selected.
select
  exists (select from pg_class where oid=to_regclass('public.tier5_proposals') and relrowsecurity) as row_security,
  (select count(*)=3 from pg_constraint where conrelid=to_regclass('public.tier5_proposals') and contype='u' and pg_get_constraintdef(oid) in ('UNIQUE (partner_key)','UNIQUE (partner_id)','UNIQUE (plan_path)')) as unique_constraints,
  exists (select from storage.buckets where id='tier5-plans' and not public and file_size_limit=10485760) as private_bucket,
  not exists (select from information_schema.table_privileges where table_schema='public' and table_name='tier5_proposals' and grantee in ('PUBLIC','authenticated','anon')) as no_browser_grants,
  (select count(distinct privilege_type)=3 from information_schema.table_privileges where table_schema='public' and table_name='tier5_proposals' and grantee='service_role' and privilege_type in ('SELECT','INSERT','UPDATE')) as server_access;
