begin;
create function public.create_church_with_owner(new_slug text,new_name text,owner_email text,owner_nickname text) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$ declare cid uuid;uid uuid;mid uuid;begin
 if not is_platform_admin() then raise exception 'unauthorized';end if;
 if new_slug !~ '^[a-z0-9-]+$' or length(trim(new_name)) not between 1 and 80 or length(trim(owner_nickname)) not between 1 and 40 then raise exception 'invalid input';end if;
 select id into uid from auth.users where lower(email)=lower(trim(owner_email));if uid is null then raise exception 'owner must register first';end if;
 insert into churches(slug,name) values(new_slug,trim(new_name)) returning id into cid;
 insert into church_members(church_id,user_id,nickname,role,status) values(cid,uid,trim(owner_nickname),'church_admin','approved') returning id into mid;
 insert into participants(church_id,member_id) values(cid,mid);
 -- 신규 교회에 사용자 지정 12개 선교회 그룹을 기본 제공한다.
 insert into groups(church_id,kind,name)
 select cid,'남선교회',n::text||'남선교회' from generate_series(1,4) n
 union all
 select cid,'여선교회',n::text||'여선교회' from generate_series(1,8) n;
 -- 2026년도 목장 기본 조직(1~28, 31~34). 개인정보는 포함하지 않는다.
 insert into groups(church_id,kind,name)
 select cid,'목장',n::text||'목장' from (select generate_series(1,28) n union all select generate_series(31,34)) numbered;
 insert into groups(church_id,kind,name) values(cid,'부서','아동부'),(cid,'부서','청소년부'),(cid,'부서','청년부');
 insert into audit_events(church_id,action,resource_id) values(cid,'create_church',cid);return cid;
end $$;
create function public.add_approved_child(cid uuid,guardian uuid,child_alias text) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$ declare child uuid;pid uuid;begin
 if not is_church_admin(cid) or not exists(select 1 from church_members where id=guardian and church_id=cid and status='approved') then raise exception 'unauthorized';end if;
 insert into child_profiles(church_id,alias) values(cid,trim(child_alias)) returning id into child;
 insert into guardian_links(church_id,guardian_member_id,child_id,status) values(cid,guardian,child,'approved');
 insert into participants(church_id,child_id) values(cid,child) returning id into pid;
 insert into audit_events(church_id,actor_id,action,resource_id) values(cid,member_id_for(cid),'approved_child_link',child);return pid;
end $$;
create function public.update_my_profile(cid uuid,new_nickname text,opt_in boolean) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin
 if member_id_for(cid) is null or length(trim(new_nickname)) not between 1 and 40 then raise exception 'unauthorized or invalid input';end if;
 update church_members set nickname=trim(new_nickname),ranking_opt_in=opt_in where id=member_id_for(cid);end $$;
create function public.mark_notification_read(nid uuid) returns void language sql security definer set search_path=public,pg_temp as $$ update notifications set read_at=now() where id=nid and recipient_member_id=member_id_for(church_id) $$;
revoke execute on function public.create_church_with_owner(text,text,text,text),public.add_approved_child(uuid,uuid,text),public.update_my_profile(uuid,text,boolean),public.mark_notification_read(uuid) from public,anon;
grant execute on function public.create_church_with_owner(text,text,text,text),public.add_approved_child(uuid,uuid,text),public.update_my_profile(uuid,text,boolean),public.mark_notification_read(uuid) to authenticated;
-- 성도 그룹 공개 범위는 활동 자녀의 소속이 아니라 직접 가입한 성인 소속으로 제한한다.
drop policy entry_groups_owner on entry_groups;
create policy entry_groups_owner on entry_groups for all to authenticated using(is_entry_author(entry_id)) with check(is_entry_author(entry_id) and exists(select 1 from group_memberships gm join participants p on p.id=gm.participant_id and p.church_id=gm.church_id where gm.group_id=entry_groups.group_id and gm.church_id=entry_groups.church_id and gm.valid_to is null and p.member_id=member_id_for(gm.church_id)));
commit;
