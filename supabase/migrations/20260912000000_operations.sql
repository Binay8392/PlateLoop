begin;
-- Legacy ADMIN and verified flags were client-writable. Require separate trusted approval.
create table admin_grants(member uuid primary key references profiles, created_at timestamptz default now());
alter table admin_grants enable row level security;
revoke all on admin_grants from public,authenticated,anon;
create or replace function my_role() returns text language sql stable security definer set search_path=public,pg_temp as $$
 select role from profiles where id=auth.uid() and (role<>'ADMIN' or exists(select from admin_grants where member=auth.uid()))
$$;
create table audit_logs(id bigint generated always as identity primary key, actor uuid, event text, subject text, created_at timestamptz default now());
alter table audit_logs enable row level security;
revoke all on audit_logs from public,anon,authenticated;
grant select on audit_logs to authenticated;
create policy admin_audit on audit_logs for select using(my_role()='ADMIN');
create function log_change() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into audit_logs(actor,event,subject) values(auth.uid(),tg_table_name||' '||tg_op,new.id::text);
 return new;
end $$;
create trigger log_review after update of verified on organizations for each row execute function log_change();
create trigger log_settings after update on platform_settings for each row execute function log_change();
create trigger log_resolution after update on complaints for each row execute function log_change();
create table assistant_usage(member uuid primary key references profiles, started timestamptz not null, calls integer not null);
alter table assistant_usage enable row level security;
revoke all on assistant_usage from public,anon,authenticated;
create function assistant_quota() returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if my_role() is null then return false; end if;
 insert into assistant_usage values(auth.uid(),date_trunc('hour',now()),1)
 on conflict(member) do update set started=excluded.started,calls=case when assistant_usage.started=excluded.started then assistant_usage.calls+1 else 1 end
 where assistant_usage.started<>excluded.started or assistant_usage.calls<15;
 return found;
end $$;
alter table organizations add constraint valid_capacity check(capacity between 0 and 10000000) not valid;
alter table organizations add constraint valid_hours check(opens<closes) not valid;
alter table profiles add constraint valid_name check(length(trim(name)) between 1 and 100) not valid;
create function normalize_exclusions() returns trigger language plpgsql as $$
begin
 new.exclusions:=array(select distinct lower(trim(x)) from unnest(new.exclusions) x where trim(x)<>'');
 return new;
end $$;
create trigger dietary before update of exclusions on organizations for each row execute function normalize_exclusions();
create function announce(body text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if my_role() is distinct from 'ADMIN' or length(trim(body)) not between 1 and 500 then raise exception 'Invalid announcement'; end if;
 insert into notifications(owner,message) select id,body from profiles where alerts;
 insert into audit_logs(actor,event,subject) values(auth.uid(),'Announcement',body);
end $$;
create unique index expiry_notice on notifications(owner,listing) where message='Expires within one hour';
create function check_windows() returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 perform expire_food();
 insert into notifications(owner,listing,message)
 select p.id,f.id,'Expires within one hour' from profiles p join food_listings f on p.id in(f.provider_id,f.volunteer,f.recipient)
 where p.alerts and f.pickup_deadline between now() and now()+interval '1 hour' and f.status not in ('CANCELLED','COMPLETED','DELIVERY_FAILED','EXPIRED')
 on conflict do nothing;
end $$;
revoke execute on function check_windows() from public,anon,authenticated;
do $$ begin
 if exists(select from pg_extension where extname='pg_cron') then perform cron.schedule('replate-windows','* * * * *','select public.check_windows()'); end if;
end $$;
commit;
