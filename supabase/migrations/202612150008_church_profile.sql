begin;

revoke execute on function public.update_my_profile(uuid,text,boolean) from public,anon,authenticated;

create function public.set_my_ranking_visibility(cid uuid, opt_in boolean) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  update church_members set ranking_opt_in=coalesce(opt_in,false)
  where id=member_id_for(cid) and church_id=cid;
  if not found then raise exception 'unauthorized'; end if;
end $$;

-- A church administrator can open a church for their own account.
-- New churches start without a preset roster, team or broader platform role.
create function public.create_church_as_admin(source_church uuid, new_name text, new_slug text) returns text
language plpgsql security definer set search_path=public,pg_temp as $$
declare
  owner_row church_members%rowtype;
  new_church_id uuid;
  owner_id uuid;
begin
  if not is_church_admin(source_church) then raise exception 'unauthorized'; end if;
  if new_name is null or length(trim(new_name)) not between 1 and 80
    or new_slug is null or new_slug !~ '^[a-z0-9][a-z0-9-]{0,62}$'
  then raise exception 'invalid church name or address'; end if;
  select * into strict owner_row from church_members where id=member_id_for(source_church);
  insert into churches(name,slug) values(trim(new_name),new_slug) returning id into new_church_id;
  insert into church_members(church_id,user_id,nickname,role,status)
  values(new_church_id,owner_row.user_id,owner_row.nickname,'church_admin','approved') returning id into owner_id;
  insert into participants(church_id,member_id) values(new_church_id,owner_id);
  insert into audit_events(church_id,actor_id,action,resource_id)
  values(new_church_id,owner_id,'church_created',new_church_id);
  return new_slug;
end $$;

revoke execute on function public.set_my_ranking_visibility(uuid,boolean),
  public.create_church_as_admin(uuid,text,text) from public,anon;
grant execute on function public.set_my_ranking_visibility(uuid,boolean),
  public.create_church_as_admin(uuid,text,text) to authenticated;
commit;
