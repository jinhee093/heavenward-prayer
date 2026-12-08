-- QR 참여: 별도 이메일·비밀번호·관리자 개별 승인 없이 유효한 초대 링크로 참여.
-- Supabase Auth 설정에서 Anonymous Sign-Ins를 별도로 활성화해야 한다.
begin;
alter table public.church_invites add column join_mode text not null default 'approval' check(join_mode in ('approval','qr'));

-- 공개 링크를 가진 사람에게 교회명과 선택 가능한 그룹 정보만 제공한다.
create function public.qr_join_info(church_slug text,invite_code text) returns jsonb
language plpgsql stable security definer set search_path=public,extensions,pg_temp as $$
declare cid uuid; cname text; result jsonb;
begin
 if church_slug !~ '^[a-z0-9-]+$' or invite_code !~ '^[0-9a-f]{32}$' then return null; end if;
 select c.id,c.name into cid,cname from churches c join church_invites i on i.church_id=c.id
 where c.slug=church_slug and c.active and i.join_mode='qr' and i.code_hash=encode(digest(invite_code,'sha256'),'hex') and i.expires_at>now() and i.remaining_uses>0;
 if cid is null then return null; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'kind',g.kind) order by g.kind,substring(g.name from '^[0-9]+')::int nulls last,g.name),'[]'::jsonb) into result
 from groups g where g.church_id=cid and g.active and g.kind in ('목장','남선교회','여선교회');
 return jsonb_build_object('churchName',cname,'groups',result);
end $$;

-- 초대 사용, 회원/참여자 생성, 소속, 현재 진행 행사 등록을 한 트랜잭션에서 처리한다.
create function public.join_with_qr(church_slug text,invite_code text,chosen_name text,shepherd_id uuid,missionary_id uuid) returns text
language plpgsql security definer set search_path=public,extensions,pg_temp as $$
declare cid uuid; inv church_invites%rowtype; member church_members%rowtype; pid uuid;
begin
 if auth.uid() is null or length(trim(chosen_name)) not between 1 and 40 or church_slug !~ '^[a-z0-9-]+$' or invite_code !~ '^[0-9a-f]{32}$' then raise exception 'invalid request'; end if;
 select id into cid from churches where slug=church_slug and active;
 if cid is null then raise exception 'church not found'; end if;
 -- 같은 계정의 반복 요청은 기존 회원/점수를 유지한다.
 perform pg_advisory_xact_lock(hashtextextended(cid::text||auth.uid()::text,0));
 select * into member from church_members where church_id=cid and user_id=auth.uid();
 if found and member.status='approved' then return church_slug; end if;
 if found and member.status='suspended' then raise exception 'access restricted'; end if;
 select * into inv from church_invites where church_id=cid and join_mode='qr' and code_hash=encode(digest(invite_code,'sha256'),'hex') and expires_at>now() and remaining_uses>0 for update;
 if not found then raise exception 'invitation expired';end if;
 if shepherd_id is not null and not exists(select 1 from groups where id=shepherd_id and church_id=cid and active and kind='목장') then raise exception 'invalid shepherd';end if;
 if missionary_id is not null and not exists(select 1 from groups where id=missionary_id and church_id=cid and active and kind in ('남선교회','여선교회')) then raise exception 'invalid missionary';end if;
 if member.id is null then
   insert into church_members(church_id,user_id,nickname,role,status,ranking_opt_in) values(cid,auth.uid(),trim(chosen_name),'member','approved',false) returning * into member;
 else
   update church_members set nickname=trim(chosen_name),status='approved' where id=member.id and role='member' and status='pending' returning * into member;
   if not found then raise exception 'access restricted';end if;
 end if;
 insert into participants(church_id,member_id) values(cid,member.id) on conflict(member_id) do nothing;
 select id into pid from participants where member_id=member.id;
 insert into group_memberships(church_id,group_id,participant_id)
 select cid,g.id,pid from groups g where g.church_id=cid and g.id in (shepherd_id,missionary_id)
 on conflict do nothing;
 -- 행사 시작 전 참가자만 허용하는 기존 정책을 QR 신규 가입자에 한하여 확장한다.
 -- 현재 진행 중인 특별기도회에 곧바로 참가할 수 있고, 가입 이후의 명단에만 반영한다.
 insert into campaign_participants(church_id,campaign_id,participant_id)
 select cid,c.id,pid from campaigns c where c.church_id=cid and c.status='active' and c.start_at<=now() and c.end_at>now()
 on conflict do nothing;
 insert into campaign_roster(church_id,campaign_id,group_id,participant_id)
 select cid,cp.campaign_id,gm.group_id,pid from campaign_participants cp join campaigns c on c.id=cp.campaign_id and c.status='active' and c.start_at<=now() and c.end_at>now() join group_memberships gm
 on gm.participant_id=pid and gm.church_id=cid and gm.valid_to is null
 where cp.participant_id=pid and cp.church_id=cid on conflict do nothing;
 update church_invites set remaining_uses=remaining_uses-1 where id=inv.id;
 insert into audit_events(church_id,actor_id,action,resource_id) values(cid,member.id,'qr_join',member.id);
 return church_slug;
end $$;
revoke execute on function public.qr_join_info(text,text),public.join_with_qr(text,text,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.qr_join_info(text,text) to anon,authenticated;
grant execute on function public.join_with_qr(text,text,text,uuid,uuid) to authenticated;
commit;
