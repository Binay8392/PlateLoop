begin;
alter table food_listings add completed_at timestamptz, add dest_lat float, add dest_lon float, add remaining numeric check(remaining>=0 and remaining<=quantity);
create function capture_destination() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.status='ACCEPTED' and old.recipient is null then
 select latitude,longitude into new.dest_lat,new.dest_lon from organizations o join profiles p on p.organization_id=o.id where p.id=new.recipient;
 end if;
 if new.status='COMPLETED' and old.status='DELIVERED' then new.completed_at:=now(); new.remaining:=new.quantity; end if;
 return new;
end $$;
create trigger capture before update of status on food_listings for each row execute function capture_destination();
create function distribute(item uuid,amount numeric) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update food_listings set remaining=remaining-amount,updated_at=now() where id=item and recipient=auth.uid() and remaining>=amount and amount>0 and status='COMPLETED' and pickup_deadline>now();
 if not found then raise exception 'Check stock, unit and expiry before distribution'; end if;
 insert into audit_logs(actor,event,subject) values(auth.uid(),'Distributed '||amount,item::text);
end $$;
create table food_requirements(id uuid primary key default gen_random_uuid(), owner uuid references profiles not null, category text not null, servings int check(servings between 1 and 100000), needed_by timestamptz not null, created_at timestamptz default now());
alter table food_requirements enable row level security;
revoke all on food_requirements from public,anon,authenticated;
grant select,insert(owner,category,servings,needed_by),delete on food_requirements to authenticated;
create policy requirements on food_requirements for select using(owner=auth.uid() or my_role()='ADMIN' or (my_role()='PROVIDER' and needed_by>now()));
create policy request_meals on food_requirements for insert with check(owner=auth.uid() and my_role()='RECIPIENT' and needed_by>now() and length(category)<=30 and exists(select from organizations o join profiles p on p.organization_id=o.id where o.verified and p.id=auth.uid()));
create policy withdraw on food_requirements for delete using(owner=auth.uid());
commit;
