begin;
alter table food_listings add picked_up_at timestamptz, add delivered_at timestamptz;
-- Re-check the remaining window before releasing food, even after a successful claim.
create function dispatch_guard() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare org organizations; arrival timestamptz; start_at timestamptz; travel int;
begin
 if old.status=new.status then return new; end if;
 if new.status in ('VOLUNTEER_ASSIGNED','PICKED_UP','IN_TRANSIT') then
 select o.* into strict org from organizations o join profiles p on p.organization_id=o.id where p.id=new.recipient and o.verified for share of o;
 start_at:=greatest(clock_timestamp(),new.pickup_from);
 select buffer_minutes+ceil(4*12742*asin(sqrt(least(1.0,sin(radians(new.dest_lat-new.latitude)/2)^2+cos(radians(new.latitude))*cos(radians(new.dest_lat))*sin(radians(new.dest_lon-new.longitude)/2)^2))))::integer into travel from platform_settings;
 arrival:=start_at+travel*interval '1 minute';
 if new.dest_lat is null or new.dest_lon is null or arrival>=new.pickup_deadline or org.exclusions && new.allergens or (org.vegetarian and not new.vegetarian)
 or (start_at at time zone 'UTC')::time<org.opens or (arrival at time zone 'UTC')::time>=org.closes
 or ((start_at at time zone 'UTC')::date<>(arrival at time zone 'UTC')::date and (org.opens<>'00:00' or org.closes<>'24:00'))
 then raise exception 'Unsafe dispatch window or recipient restrictions changed'; end if;
 end if;
 if new.status='PICKED_UP' then new.picked_up_at:=clock_timestamp(); end if;
 if new.status='DELIVERED' then new.delivered_at:=clock_timestamp(); end if;
 return new;
end $$;
create trigger dispatch before update of status on food_listings for each row execute function dispatch_guard();
commit;
