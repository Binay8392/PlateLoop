begin;
drop policy "Public read profiles" on profiles;
drop policy "Users can insert own profile" on profiles;
drop policy "Users can update own profile" on profiles;
drop policy "Public read organizations" on organizations;
drop policy "Authenticated users can insert organizations" on organizations;
drop policy "Authenticated users can update organizations" on organizations;
drop policy "Public read food listings" on food_listings;
drop policy "Providers can insert food listings" on food_listings;
drop policy "Providers can update food listings" on food_listings;
drop policy "Public read donation matches" on donation_matches;
drop policy "Authenticated insert donation matches" on donation_matches;
alter table profiles drop constraint profiles_role_check,
 add constraint profiles_role_check check(role in ('ADMIN','RECIPIENT','PROVIDER','VOLUNTEER')),
 add available boolean default false not null, add alerts boolean default true not null;
alter table organizations add opens time default '08:00', add closes time default '20:00',
 add vegetarian boolean default false, add exclusions text[] default '{}', add demand text;
alter table food_listings drop constraint food_listings_status_check,
 add constraint rescue_state check(status in ('CREATED','AVAILABLE','MATCHED','ACCEPTED','VOLUNTEER_ASSIGNED','PICKED_UP','IN_TRANSIT','DELIVERED','COMPLETED','REJECTED','EXPIRED','CANCELLED','DELIVERY_FAILED','PICKUP_ASSIGNED','COLLECTED')),
 add recipient uuid references profiles, add volunteer uuid references profiles,
 add address text, add destination text, add pickup_from timestamptz,
 add vegetarian boolean, add allergens text[], add description text,
 add packaging text, add temperature numeric, add declared boolean default false,
 add inspected boolean default false, add photos text[] default '{}',
 add constraint rescue_provider foreign key(provider_id) references profiles not valid;
create index incoming on food_listings(recipient,created_at);
create index trips on food_listings(volunteer);
create table donation_status_history(id bigint generated always as identity primary key,listing uuid references food_listings not null, actor uuid, status text not null, created_at timestamptz default clock_timestamp());
create index timeline on donation_status_history(listing,id);
create table notifications(id bigint generated always as identity primary key,owner uuid references profiles not null, message text not null, listing uuid references food_listings, seen boolean default false, created_at timestamptz default now());
create index inbox on notifications(owner,id);
create table verification_tokens(listing uuid references food_listings, stage text, digest bytea not null, expires timestamptz not null, used timestamptz, primary key(listing,stage));
create table complaints(id bigint generated always as identity primary key, listing uuid references food_listings, author uuid references profiles, detail text check(length(detail) between 1 and 2000), resolved boolean default false,created_at timestamptz default now());
create table platform_settings(id boolean primary key check(id), weights integer[] not null, buffer_minutes int not null check(buffer_minutes between 10 and 120),
 check(array_length(weights,1)=7 and array_ndims(weights)=1 and array_position(weights,null) is null and 0<=all(weights) and 100>=all(weights) and weights[1]+weights[2]+weights[3]+weights[4]+weights[5]+weights[6]+weights[7]=100));
insert into platform_settings values(true,'{25,20,20,15,10,5,5}',20);
alter table donation_status_history enable row level security;
alter table notifications enable row level security;
alter table verification_tokens enable row level security;
alter table complaints enable row level security;
alter table platform_settings enable row level security;
revoke all on profiles,organizations,food_listings,donation_matches,donation_status_history,notifications,verification_tokens,complaints,platform_settings from public,anon,authenticated;
grant select on profiles,organizations,food_listings,donation_matches,donation_status_history,notifications,complaints,platform_settings to authenticated;
grant update(seen) on notifications to authenticated;
grant update(name,available,alerts) on profiles to authenticated;
grant update(capacity,opens,closes,vegetarian,exclusions,demand,address,latitude,longitude) on organizations to authenticated;
grant update(weights,buffer_minutes) on platform_settings to authenticated;
grant update(resolved),insert(listing,author,detail) on complaints to authenticated;

create function my_role() returns text language sql stable security definer set search_path=public,pg_temp as $$
 select role from profiles where id=auth.uid()
$$;
create policy self_read on profiles for select using(id=auth.uid() or my_role()='ADMIN');
create policy self_edit on profiles for update using(id=auth.uid());
create policy org_read on organizations for select using(my_role()='ADMIN' or id in(select organization_id from profiles where id=auth.uid()));
create policy org_edit on organizations for update using(id in(select organization_id from profiles where id=auth.uid() and role='RECIPIENT'));
create policy visible on food_listings for select using(
 auth.uid() in(provider_id,recipient,volunteer) or my_role()='ADMIN' or
 (declared and pickup_deadline>now() and (
 (status in ('MATCHED','AVAILABLE') and exists(select from profiles p join organizations o on o.id=p.organization_id where p.id=auth.uid() and p.role='RECIPIENT' and o.verified and p.available))
 or (status='ACCEPTED' and exists(select from profiles where id=auth.uid() and role='VOLUNTEER' and available)))));
create policy events on donation_status_history for select using(exists(select from food_listings f where f.id=listing));
create policy matches on donation_matches for select using(exists(select from food_listings f where f.id=food_listing_id and (provider_id=auth.uid() or my_role()='ADMIN')));
create policy inbox_read on notifications for select using(owner=auth.uid());
create policy inbox_seen on notifications for update using(owner=auth.uid());
create policy reports on complaints for select using(author=auth.uid() or my_role()='ADMIN');
create policy report on complaints for insert with check(author=auth.uid() and exists(select from food_listings f where f.id=listing and auth.uid() in(f.provider_id,f.recipient,f.volunteer)));
create policy resolve on complaints for update using(my_role()='ADMIN');
create policy config on platform_settings for all using(my_role()='ADMIN');

create function register_member() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare r text:=new.raw_user_meta_data->>'role'; org uuid; n text:=left(trim(new.raw_user_meta_data->>'name'),100);
begin
 if r is null or r not in ('RECIPIENT','VOLUNTEER','PROVIDER') then r:='PROVIDER'; end if;
 n:=coalesce(nullif(n,''),'Member');
 if r='RECIPIENT' then insert into organizations(name,type) values(n,'NGO') returning id into org; end if;
 insert into profiles(id,name,email,role,organization_id) values(new.id,n,new.email,r,org);
 return new;
end $$;
create trigger member after insert on auth.users for each row execute function register_member();

create function approve_ngo(org uuid, approved boolean) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if my_role() is distinct from 'ADMIN' then raise exception 'Administrator required'; end if;
 update organizations set verified=approved where id=org and verified is distinct from approved;
 if found then insert into notifications(owner,message) select id,case when approved then 'NGO approved' else 'NGO approval revoked' end from profiles where organization_id=org; end if;
end $$;

create function record_event() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if tg_op='INSERT' or old.status<>new.status then
 insert into donation_status_history(listing,status,actor) values(new.id,new.status,auth.uid());
 insert into notifications(owner,listing,message) select id,new.id,new.food_name||' · '||new.status from profiles
 where alerts and id in(new.provider_id,new.recipient,new.volunteer) and new.status<>'CREATED';
 end if;
 return new;
end $$;
create trigger rescue_event after insert or update on food_listings for each row execute function record_event();
-- Daily capacity is in servings, using two servings per kilogram. All operating hours use UTC.
create function rank_internal(item uuid, all_orgs boolean) returns table(org uuid, name text, km float, minutes int, factors int[], score numeric)
language sql stable security definer set search_path=public,pg_temp as $$
with candidates as (
 select o.id org,o.name,o.capacity,o.demand,o.vegetarian pref,o.opens,o.closes,
 f.category,f.vegetarian,f.pickup_deadline,greatest(f.pickup_from,now()) departure,
 f.quantity*case when f.unit='KG' then 2 else 1 end need,
 12742*asin(sqrt(least(1.0,sin(radians(o.latitude-f.latitude)/2)^2+cos(radians(f.latitude))*cos(radians(o.latitude))*sin(radians(o.longitude-f.longitude)/2)^2))) km,
 s.weights,s.buffer_minutes,
 (select coalesce(sum(x.quantity*case when x.unit='KG' then 2 else 1 end),0) from food_listings x join profiles z on z.id=x.recipient where z.organization_id=o.id and x.status not in ('CANCELLED','EXPIRED','DELIVERY_FAILED') and (x.status<>'COMPLETED' or x.updated_at>=date_trunc('day',now(),'UTC'))) taken,
 (select count(*) from food_listings x where x.recipient=p.id and x.status='COMPLETED') served,
 (select count(*) from food_listings x where x.recipient=p.id and x.status='DELIVERY_FAILED') failed
 from food_listings f cross join platform_settings s cross join organizations o join profiles p on p.organization_id=o.id
 where f.id=item and f.declared and f.status in ('AVAILABLE','MATCHED')
 and (all_orgs or f.provider_id=auth.uid() or p.id=auth.uid() or my_role()='ADMIN')
 and p.role='RECIPIENT' and p.available and o.verified and length(trim(o.address))>2 and o.latitude is not null and o.longitude is not null
 and (not o.vegetarian or f.vegetarian) and not(o.exclusions && f.allergens)
 and not exists(select from donation_status_history h where h.listing=item and h.actor=p.id and h.status='REJECTED')
), travel as (
 select *,ceil(km*4)::int+buffer_minutes minutes from candidates where capacity-taken>=need
), eligible as (
 select *,array[greatest(0,100-minutes),round(100*need/(capacity-taken))::int,
 greatest(0,100-floor(extract(epoch from pickup_deadline-now())/360)::int),
 case when demand=category then 100 else 0 end,
 case when exists(select from profiles where role='VOLUNTEER' and available) then 100 else 0 end,
 ((served+1)*100/(served+failed+2))::int,case when pref=vegetarian then 100 else 50 end] factors
 from travel where departure+minutes*interval '1 minute'<pickup_deadline
 and (departure at time zone 'UTC')::time>=opens and (departure at time zone 'UTC')::time+minutes*interval '1 minute'<closes
 and ((opens='00:00' and closes='24:00') or (departure at time zone 'UTC')::date=((departure+minutes*interval '1 minute') at time zone 'UTC')::date)
)
select org,name,km,minutes,factors,(select sum(weights[i]*factors[i])/100.0 from generate_series(1,7) i) score
 from eligible order by score desc,served,km,org limit 5
$$;
revoke execute on function rank_internal(uuid,boolean) from public,anon,authenticated;
create function recommendations(item uuid) returns table(org uuid,name text,km float,minutes int,factors int[],score numeric) language sql stable security definer set search_path=public,pg_temp as $$ select * from rank_internal(item,false) $$;
create function suggest(item uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into donation_matches(food_listing_id,recipient_organization_id,distance_km,match_score)
 select item,org,km,score from rank_internal(item,true);
 if found then
 update food_listings set status='MATCHED' where id=item;
 insert into notifications(owner,listing,message) select p.id,item,'Recommended donation · '||f.food_name from rank_internal(item,true) r join profiles p on p.organization_id=r.org join food_listings f on f.id=item where p.alerts and not exists(select from notifications where owner=p.id and listing=item);
 end if;
end $$;
revoke execute on function suggest(uuid) from public,anon,authenticated;
create function publish_food(payload jsonb,item uuid default null) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare d food_listings; target uuid:=coalesce(item,gen_random_uuid());
begin
 if my_role() is distinct from 'PROVIDER' then raise exception 'Donor required'; end if;
 d:=jsonb_populate_record(null::food_listings,payload);
 d.allergens:=array(select distinct lower(trim(x)) from unnest(d.allergens) x where trim(x)<>'');
 if not coalesce(d.declared and d.vegetarian is not null and d.unit in ('KG','SERVINGS') and d.quantity between 0.01 and 100000 and length(trim(d.food_name)) between 1 and 120 and length(trim(d.address)) between 3 and 500 and d.latitude is not null and d.longitude is not null and d.temperature between -100 and 150 and length(trim(d.packaging))>0 and cardinality(d.allergens)>0 and d.prepared_at<=now() and d.pickup_from>=d.prepared_at and d.pickup_deadline>greatest(d.pickup_from,now()) and d.pickup_deadline<now()+interval '1 year' and cardinality(d.photos)<=4,false)
 or exists(select from unnest(d.photos) path where split_part(path,'/',1)<>auth.uid()::text)
 then raise exception 'Check quantity, location, safety details and pickup times'; end if;
 if item is not null then
 update food_listings set status='AVAILABLE', food_name=d.food_name,category=d.category,quantity=d.quantity,unit=d.unit,address=d.address,latitude=d.latitude,longitude=d.longitude,prepared_at=d.prepared_at,pickup_from=d.pickup_from,pickup_deadline=d.pickup_deadline,vegetarian=d.vegetarian,allergens=d.allergens,description=d.description,temperature=d.temperature,packaging=d.packaging,storage_type=d.storage_type,photos=d.photos,declared=true
 where id=item and provider_id=auth.uid() and status in ('AVAILABLE','MATCHED') and pickup_deadline>now();
 if not found then raise exception 'Listing no longer editable'; end if;
 else
 insert into food_listings(id,provider_id,status,food_name,category,quantity,unit,address,latitude,longitude,prepared_at,pickup_from,pickup_deadline,vegetarian,allergens,description,temperature,packaging,storage_type,photos,declared)
 values(target,auth.uid(),'CREATED',d.food_name,d.category,d.quantity,d.unit,d.address,d.latitude,d.longitude,d.prepared_at,d.pickup_from,d.pickup_deadline,d.vegetarian,d.allergens,d.description,d.temperature,d.packaging,d.storage_type,d.photos,true);
 update food_listings set status='AVAILABLE' where id=target;
 end if;
 perform suggest(target);
 return target;
end $$;

create function handoff(item uuid, action text, code text default '') returns text language plpgsql security definer set search_path=public,pg_temp as $$
declare f food_listings; p profiles; u uuid:=auth.uid(); token text; next_state text;
begin
 select * into strict p from profiles where id=u for update;
 select * into strict f from food_listings where id=item for update;
 if action='CANCELLED' and u=f.provider_id and f.status in ('MATCHED','AVAILABLE','ACCEPTED','VOLUNTEER_ASSIGNED') then next_state:=action;
 elsif action='DELIVERY_FAILED' and u in(f.volunteer,f.recipient) and f.status in ('PICKED_UP','IN_TRANSIT','DELIVERED') then next_state:=action;
 elsif not f.declared or f.pickup_deadline<=clock_timestamp() then raise exception 'Expired or missing declaration';
 elsif action in ('ACCEPTED','REJECTED') and p.role='RECIPIENT' and f.status in ('MATCHED','AVAILABLE') then
 perform from organizations where id=p.organization_id for update;
 if not exists(select from rank_internal(item,true) where org=p.organization_id) then raise exception 'No longer eligible'; end if;
 if action='REJECTED' then
 update food_listings set status='REJECTED' where id=item;
 update food_listings set status='AVAILABLE' where id=item;
 perform suggest(item);
 return 'Declined';
 end if;
 update food_listings set recipient=u,destination=(select address from organizations where id=p.organization_id),status='ACCEPTED' where id=item;
 return 'Accepted';
 elsif action='VOLUNTEER_ASSIGNED' and f.status='ACCEPTED' and p.role='VOLUNTEER' and p.available then
 update food_listings set volunteer=u,status=action where id=item;
 return 'Assigned';
 elsif action='RELEASE' and u=f.volunteer and f.status='VOLUNTEER_ASSIGNED' then
 delete from verification_tokens where listing=item and used is null;
 update food_listings set volunteer=null,status='ACCEPTED' where id=item;
 return 'Released';
 elsif action='TOKEN' and ((u=f.provider_id and f.status='VOLUNTEER_ASSIGNED') or (u=f.recipient and f.status='IN_TRANSIT')) then
 token:=gen_random_uuid()::text;
 insert into verification_tokens values(item,f.status,sha256(convert_to(token,'UTF8')),least(clock_timestamp()+interval '10 minutes',f.pickup_deadline),null)
 on conflict(listing,stage) do update set digest=excluded.digest,expires=excluded.expires where verification_tokens.used is null;
 return token;
 elsif action='VERIFY' and u=f.volunteer and f.status in ('VOLUNTEER_ASSIGNED','IN_TRANSIT') and f.pickup_from<=clock_timestamp() then
 update verification_tokens set used=clock_timestamp() where listing=item and stage=f.status and digest=sha256(convert_to(code,'UTF8')) and expires>clock_timestamp() and used is null;
 if not found then raise exception 'Invalid or expired code'; end if;
 next_state:=case when f.status='IN_TRANSIT' then 'DELIVERED' else 'PICKED_UP' end;
 elsif action='IN_TRANSIT' and u=f.volunteer and f.status='PICKED_UP' then next_state:=action;
 elsif action='COMPLETED' and u=f.recipient and f.status='DELIVERED' then next_state:=action;
 else raise exception 'Action unavailable'; end if;
 update food_listings set status=next_state,inspected=(next_state='COMPLETED') where id=item;
 return next_state;
end $$;
create function impact() returns table(completed bigint,kg numeric,servings numeric) language sql stable security definer set search_path=public,pg_temp as $$
 select count(*),coalesce(sum(quantity) filter(where unit='KG'),0),coalesce(sum(quantity) filter(where unit='SERVINGS'),0) from food_listings where status='COMPLETED'
$$;
create function expire_food() returns void language sql security definer set search_path=public,pg_temp as $$
 update food_listings set status='EXPIRED' where pickup_deadline<=now() and status in ('AVAILABLE','MATCHED','ACCEPTED','VOLUNTEER_ASSIGNED','PICKED_UP','IN_TRANSIT','DELIVERED')
$$;
revoke execute on function expire_food() from public,anon,authenticated;
do $$ begin
 if exists(select from pg_publication where pubname='supabase_realtime') then alter publication supabase_realtime add table notifications,food_listings; end if;
end $$;
commit;
