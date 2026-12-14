begin;
create table public.tier5_proposals (
 id uuid primary key,
 owner_id uuid not null references auth.users(id),
 partner_key text not null unique check(length(partner_key)>0),
 partner_id text unique,
 plan_path text not null unique,
 payload jsonb not null,
 version integer not null default 1,
 created_at timestamptz not null default now()
);
alter table public.tier5_proposals enable row level security;
revoke all on public.tier5_proposals from public, anon, authenticated;
grant select,insert,update on public.tier5_proposals to service_role;
insert into storage.buckets(id,name,public,file_size_limit)
 values ('tier5-plans','tier5-plans',false,10485760)
 on conflict(id) do update set public=false,file_size_limit=10485760;
commit;
