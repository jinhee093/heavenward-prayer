-- 기도앱 운영용 초기 스키마. 테스트 프로젝트에서 먼저 적용한다.
begin;
create extension if not exists pgcrypto;
create type public.member_role as enum ('member','leader','church_admin');
create type public.member_status as enum ('pending','approved','suspended');
create type public.completion_status as enum ('pending','completed','rejected','cancelled');
create type public.entry_visibility as enum ('private','church','groups');
create table public.churches(id uuid primary key default gen_random_uuid(),slug text unique not null check(slug ~ '^[a-z0-9-]+$'),name text not null,timezone text not null default 'Asia/Seoul',active boolean not null default true,created_at timestamptz not null default now());
create table public.platform_admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table public.church_members(id uuid primary key default gen_random_uuid(),church_id uuid not null references churches(id),user_id uuid not null references auth.users(id),nickname text not null check(length(nickname) between 1 and 40),role member_role not null default 'member',status member_status not null default 'pending',ranking_opt_in boolean not null default false,created_at timestamptz not null default now(),unique(church_id,user_id),unique(church_id,id));
create table public.church_invites(id uuid primary key default gen_random_uuid(),church_id uuid not null references churches(id),code_hash text not null unique,expires_at timestamptz not null,remaining_uses int not null check(remaining_uses>=0));
create table public.child_profiles(id uuid primary key default gen_random_uuid(),church_id uuid not null references churches(id),alias text not null check(length(alias) between 1 and 40),active boolean not null default true,unique(church_id,id));
create table public.guardian_links(church_id uuid not null,guardian_member_id uuid not null,child_id uuid not null,status member_status not null default 'pending',primary key(guardian_member_id,child_id),foreign key(church_id,guardian_member_id) references church_members(church_id,id),foreign key(church_id,child_id) references child_profiles(church_id,id));
create table public.participants(id uuid primary key default gen_random_uuid(),church_id uuid not null references churches(id),member_id uuid,child_id uuid,active boolean not null default true,check((member_id is null)<>(child_id is null)),unique(church_id,id),unique(member_id),unique(child_id),foreign key(church_id,member_id) references church_members(church_id,id),foreign key(church_id,child_id) references child_profiles(church_id,id));
create table public.groups(id uuid primary key default gen_random_uuid(),church_id uuid not null references churches(id),kind text not null,name text not null,active boolean not null default true,unique(church_id,id),unique(church_id,kind,name));
create table public.group_memberships(id uuid primary key default gen_random_uuid(),church_id uuid not null,group_id uuid not null,participant_id uuid not null,valid_from timestamptz not null default now(),valid_to timestamptz,check(valid_to is null or valid_to>valid_from),foreign key(church_id,group_id) references groups(church_id,id),foreign key(church_id,participant_id) references participants(church_id,id));
create unique index group_memberships_active on group_memberships(group_id,participant_id) where valid_to is null;
create table public.group_leaders(church_id uuid not null,group_id uuid not null,member_id uuid not null,primary key(group_id,member_id),foreign key(church_id,group_id) references groups(church_id,id),foreign key(church_id,member_id) references church_members(church_id,id));
create table public.campaigns(id uuid primary key default gen_random_uuid(),church_id uuid not null references churches(id),name text not null,description text not null default '',kind text not null check(kind in ('special','annual')),start_at timestamptz not null,end_at timestamptz not null,status text not null default 'draft' check(status in ('draft','active','ended')),check(start_at<end_at),unique(church_id,id));
create table public.campaign_participants(church_id uuid not null,campaign_id uuid not null,participant_id uuid not null,primary key(campaign_id,participant_id),foreign key(church_id,campaign_id) references campaigns(church_id,id),foreign key(church_id,participant_id) references participants(church_id,id));
create table public.campaign_roster(church_id uuid not null,campaign_id uuid not null,group_id uuid not null,participant_id uuid not null,primary key(campaign_id,group_id,participant_id),foreign key(campaign_id,participant_id) references campaign_participants(campaign_id,participant_id),foreign key(church_id,campaign_id) references campaigns(church_id,id),foreign key(church_id,group_id) references groups(church_id,id),foreign key(church_id,participant_id) references participants(church_id,id));
create table public.mission_definitions(id uuid primary key default gen_random_uuid(),church_id uuid not null,campaign_id uuid not null,title text not null,description text not null default '',kind text not null,points int not null check(points between 0 and 1000),repeat_period text not null default 'daily' check(repeat_period in ('daily','weekly','once')),approval_required boolean not null default false,active boolean not null default true,unique(church_id,id),foreign key(church_id,campaign_id) references campaigns(church_id,id));
create table public.activity_events(id uuid primary key default gen_random_uuid(),church_id uuid not null,participant_id uuid not null,recorded_by uuid not null,kind text not null,local_date date not null,created_at timestamptz not null default now(),unique(church_id,id),foreign key(church_id,participant_id) references participants(church_id,id),foreign key(church_id,recorded_by) references church_members(church_id,id));
create table public.mission_completions(id uuid primary key default gen_random_uuid(),church_id uuid not null,mission_id uuid not null,campaign_id uuid not null,participant_id uuid not null,recorded_by uuid not null,activity_event_id uuid not null,period_key text not null,status completion_status not null,credited_points int not null check(credited_points>=0),created_at timestamptz not null default now(),unique(mission_id,participant_id,period_key),foreign key(church_id,mission_id) references mission_definitions(church_id,id),foreign key(church_id,campaign_id) references campaigns(church_id,id),foreign key(church_id,participant_id) references participants(church_id,id),foreign key(church_id,recorded_by) references church_members(church_id,id),foreign key(church_id,activity_event_id) references activity_events(church_id,id));
create table public.mission_audit_events(id uuid primary key default gen_random_uuid(),church_id uuid not null references churches(id),completion_id uuid not null references mission_completions(id),actor_id uuid not null references church_members(id),action text not null,reason text,created_at timestamptz not null default now());
create table public.prayer_entries(id uuid primary key default gen_random_uuid(),church_id uuid not null,author_member_id uuid not null,title text not null default '나의 기도' check(length(title)<=100),body text not null check(length(body) between 1 and 5000),recorded_date date not null,visibility entry_visibility not null default 'private',status text not null default 'active' check(status in ('active','hidden','deleted')),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(church_id,id),foreign key(church_id,author_member_id) references church_members(church_id,id));
create table public.entry_groups(church_id uuid not null,entry_id uuid not null,group_id uuid not null,primary key(entry_id,group_id),foreign key(church_id,entry_id) references prayer_entries(church_id,id) on delete cascade,foreign key(church_id,group_id) references groups(church_id,id));
create table public.entry_media(id uuid primary key default gen_random_uuid(),church_id uuid not null,entry_id uuid not null,object_key text unique not null,mime text not null check(mime in ('image/jpeg','image/png','image/webp')),bytes int not null check(bytes between 1 and 5242880),foreign key(church_id,entry_id) references prayer_entries(church_id,id) on delete cascade);
create table public.comments(id uuid primary key default gen_random_uuid(),church_id uuid not null,entry_id uuid not null,author_member_id uuid not null,body text not null check(length(body) between 1 and 500),created_at timestamptz not null default now(),foreign key(church_id,entry_id) references prayer_entries(church_id,id) on delete cascade,foreign key(church_id,author_member_id) references church_members(church_id,id));
create table public.reactions(church_id uuid not null,entry_id uuid not null,actor_member_id uuid not null,created_at timestamptz not null default now(),primary key(entry_id,actor_member_id),foreign key(church_id,entry_id) references prayer_entries(church_id,id) on delete cascade,foreign key(church_id,actor_member_id) references church_members(church_id,id));
create table public.reports(id uuid primary key default gen_random_uuid(),church_id uuid not null,reporter_member_id uuid not null,entry_id uuid not null,reason text not null,status text not null default 'pending' check(status in ('pending','resolved','dismissed')),created_at timestamptz not null default now(),foreign key(church_id,reporter_member_id) references church_members(church_id,id),foreign key(church_id,entry_id) references prayer_entries(church_id,id));
create table public.notifications(id uuid primary key default gen_random_uuid(),church_id uuid not null,recipient_member_id uuid not null,kind text not null,message text not null,read_at timestamptz,created_at timestamptz not null default now(),foreign key(church_id,recipient_member_id) references church_members(church_id,id));
create table public.consents(id uuid primary key default gen_random_uuid(),church_id uuid not null,member_id uuid not null,kind text not null,version text not null,agreed_at timestamptz not null default now(),revoked_at timestamptz,foreign key(church_id,member_id) references church_members(church_id,id));
create table public.bible_references(id uuid primary key default gen_random_uuid(),church_id uuid not null references churches(id),reference text not null,topic text,day date);
create table public.church_sermon_channels(church_id uuid primary key references churches(id),handle text not null,channel_id text,uploads_playlist_id text,enabled boolean not null default true);
create table public.sermon_catalog(church_id uuid not null references churches(id),video_id text not null,channel_id text not null,title text not null,thumbnail_url text,published_at timestamptz,refreshed_at timestamptz not null default now(),active boolean not null default true,primary key(church_id,video_id));
create table public.sermon_topic_tags(church_id uuid not null,video_id text not null,topic text not null,primary key(church_id,video_id,topic),foreign key(church_id,video_id) references sermon_catalog(church_id,video_id) on delete cascade);
create table public.audit_events(id uuid primary key default gen_random_uuid(),church_id uuid not null references churches(id),actor_id uuid references church_members(id),action text not null,resource_id uuid,created_at timestamptz not null default now());

create index church_member_lookup on church_members(user_id,church_id,status);
create index completion_rank_lookup on mission_completions(church_id,campaign_id,status,participant_id);
create index entry_feed_lookup on prayer_entries(church_id,status,created_at desc);
create index comments_entry_lookup on comments(entry_id,created_at);

-- 아래 도우미는 호출자의 실제 멤버십만 확인한다. 우회 가능한 사용자 제공 역할을 사용하지 않는다.
create function public.member_id_for(cid uuid) returns uuid language sql stable security definer set search_path=public,pg_temp as $$ select m.id from church_members m join churches c on c.id=m.church_id where m.church_id=cid and m.user_id=auth.uid() and m.status='approved' and c.active limit 1 $$;
create function public.is_church_admin(cid uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from church_members where id=member_id_for(cid) and role='church_admin') $$;
create function public.is_platform_admin() returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from platform_admins where user_id=auth.uid()) $$;
create function public.can_record(cid uuid,pid uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from participants p where p.church_id=cid and p.id=pid and p.active and (p.member_id=member_id_for(cid) or exists(select 1 from guardian_links g join child_profiles c on c.id=g.child_id and c.active where g.church_id=cid and g.guardian_member_id=member_id_for(cid) and g.child_id=p.child_id and g.status='approved'))) $$;
create function public.is_entry_author(eid uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from prayer_entries e where e.id=eid and e.author_member_id=member_id_for(e.church_id)) $$;
create function public.can_read_entry(eid uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from prayer_entries e where e.id=eid and e.status='active' and member_id_for(e.church_id) is not null and (e.author_member_id=member_id_for(e.church_id) or e.visibility='church' or (e.visibility='groups' and exists(select 1 from entry_groups eg join group_memberships gm on gm.group_id=eg.group_id and gm.church_id=eg.church_id and gm.valid_to is null join participants p on p.id=gm.participant_id and p.member_id=member_id_for(e.church_id) where eg.entry_id=e.id)))) $$;
create function public.can_publish_interaction(eid uuid) returns boolean language sql stable security definer set search_path=public,pg_temp as $$ select exists(select 1 from prayer_entries e where e.id=eid and e.visibility<>'private' and can_read_entry(eid)) $$;

-- 공개 역할에 모든 테이블의 RLS 강제.
do $$ declare t text; begin foreach t in array array['churches','platform_admins','church_members','church_invites','child_profiles','guardian_links','participants','groups','group_memberships','group_leaders','campaigns','campaign_participants','campaign_roster','mission_definitions','activity_events','mission_completions','mission_audit_events','prayer_entries','entry_groups','entry_media','comments','reactions','reports','notifications','consents','bible_references','church_sermon_channels','sermon_catalog','sermon_topic_tags','audit_events'] loop execute format('alter table public.%I enable row level security',t); end loop; end $$;
create policy churches_member_read on churches for select to authenticated using(member_id_for(id) is not null or is_platform_admin());
create policy church_platform_manage on churches for all to authenticated using(is_platform_admin()) with check(is_platform_admin());
create policy member_self_read on church_members for select to authenticated using(user_id=auth.uid() or is_church_admin(church_id));
create policy member_approve on church_members for update to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy invite_admin on church_invites for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy child_read on child_profiles for select to authenticated using(is_church_admin(church_id) or exists(select 1 from guardian_links g where g.child_id=id and g.guardian_member_id=member_id_for(church_id) and g.status='approved'));
create policy child_admin on child_profiles for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy guardian_read on guardian_links for select to authenticated using(guardian_member_id=member_id_for(church_id) or is_church_admin(church_id));
create policy guardian_admin on guardian_links for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy participants_self on participants for select to authenticated using(can_record(church_id,id) or is_church_admin(church_id));
create policy participant_admin on participants for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy group_read on groups for select to authenticated using(member_id_for(church_id) is not null);
create policy group_admin on groups for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy group_membership_self on group_memberships for select to authenticated using(is_church_admin(church_id) or can_record(church_id,participant_id));
create policy group_membership_admin on group_memberships for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy group_leaders_admin on group_leaders for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy campaign_read on campaigns for select to authenticated using(member_id_for(church_id) is not null);
create policy campaign_admin on campaigns for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy roster_admin on campaign_roster for select to authenticated using(is_church_admin(church_id));
create policy campaign_participant_read on campaign_participants for select to authenticated using(is_church_admin(church_id) or can_record(church_id,participant_id));
create policy mission_read on mission_definitions for select to authenticated using(member_id_for(church_id) is not null);
create policy mission_admin on mission_definitions for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy activity_read on activity_events for select to authenticated using(can_record(church_id,participant_id) or is_church_admin(church_id));
create policy completion_read on mission_completions for select to authenticated using(can_record(church_id,participant_id) or is_church_admin(church_id));
create policy completion_audit_read on mission_audit_events for select to authenticated using(is_church_admin(church_id) or actor_id=member_id_for(church_id));
create policy entry_read on prayer_entries for select to authenticated using(can_read_entry(id));
create policy entry_insert on prayer_entries for insert to authenticated with check(author_member_id=member_id_for(church_id));
create policy entry_update on prayer_entries for update to authenticated using(author_member_id=member_id_for(church_id)) with check(author_member_id=member_id_for(church_id));
create policy entry_delete on prayer_entries for delete to authenticated using(author_member_id=member_id_for(church_id));
create policy entry_groups_read on entry_groups for select to authenticated using(can_read_entry(entry_id));
create policy entry_groups_owner on entry_groups for all to authenticated using(is_entry_author(entry_id)) with check(is_entry_author(entry_id) and exists(select 1 from group_memberships gm where gm.group_id=entry_groups.group_id and gm.church_id=entry_groups.church_id and gm.valid_to is null and can_record(gm.church_id,gm.participant_id)));
create policy media_read on entry_media for select to authenticated using(can_read_entry(entry_id));
create policy media_write on entry_media for all to authenticated using(is_entry_author(entry_id)) with check(is_entry_author(entry_id));
create policy comments_read on comments for select to authenticated using(can_publish_interaction(entry_id));
create policy comments_insert on comments for insert to authenticated with check(author_member_id=member_id_for(church_id) and can_publish_interaction(entry_id));
create policy comments_change on comments for update to authenticated using(author_member_id=member_id_for(church_id) and can_publish_interaction(entry_id)) with check(author_member_id=member_id_for(church_id) and can_publish_interaction(entry_id));
create policy comments_delete on comments for delete to authenticated using(author_member_id=member_id_for(church_id));
create policy reaction_read on reactions for select to authenticated using(can_publish_interaction(entry_id));
create policy reaction_insert on reactions for insert to authenticated with check(actor_member_id=member_id_for(church_id) and can_publish_interaction(entry_id));
create policy reaction_delete on reactions for delete to authenticated using(actor_member_id=member_id_for(church_id));
create policy report_read on reports for select to authenticated using(reporter_member_id=member_id_for(church_id) or is_church_admin(church_id));
create policy report_insert on reports for insert to authenticated with check(reporter_member_id=member_id_for(church_id) and can_publish_interaction(entry_id));
create policy report_change on reports for update to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy notification_own on notifications for select to authenticated using(recipient_member_id=member_id_for(church_id));
create policy notification_read on notifications for update to authenticated using(recipient_member_id=member_id_for(church_id)) with check(recipient_member_id=member_id_for(church_id));
create policy consent_own on consents for select to authenticated using(member_id=member_id_for(church_id));
create policy bible_read on bible_references for select to authenticated using(member_id_for(church_id) is not null);
create policy bible_admin on bible_references for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy channel_read on church_sermon_channels for select to authenticated using(member_id_for(church_id) is not null);
create policy channel_admin on church_sermon_channels for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy sermon_read on sermon_catalog for select to authenticated using(member_id_for(church_id) is not null);
create policy sermon_admin on sermon_catalog for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy sermon_tags_read on sermon_topic_tags for select to authenticated using(member_id_for(church_id) is not null);
create policy sermon_tags_admin on sermon_topic_tags for all to authenticated using(is_church_admin(church_id)) with check(is_church_admin(church_id));
create policy audit_admin on audit_events for select to authenticated using(is_church_admin(church_id));

-- 가입은 만료형 초대 코드로만 요청하며 승인은 관리자가 수행한다.
create function public.request_join(invite_code text, chosen_name text) returns uuid language plpgsql security definer set search_path=public,extensions,pg_temp as $$ declare inv church_invites%rowtype; mid uuid; begin
  if auth.uid() is null or length(trim(chosen_name)) not between 1 and 40 then raise exception 'invalid request'; end if;
  select * into inv from church_invites where code_hash=encode(digest(invite_code,'sha256'),'hex') and expires_at>now() and remaining_uses>0 for update;
  if not found then raise exception 'invalid or expired invitation'; end if;
  select id into mid from church_members where church_id=inv.church_id and user_id=auth.uid(); if mid is not null then return mid; end if;
  insert into church_members(church_id,user_id,nickname) values(inv.church_id,auth.uid(),trim(chosen_name)) returning id into mid;
  update church_invites set remaining_uses=remaining_uses-1 where id=inv.id; return mid;
end $$;
create function public.approve_member(cid uuid,mid uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin
  if not is_church_admin(cid) then raise exception 'unauthorized'; end if;
  update church_members set status='approved' where id=mid and church_id=cid;
  if not found then raise exception 'not found'; end if;
  insert into participants(church_id,member_id) values(cid,mid) on conflict(member_id) do nothing;
  insert into audit_events(church_id,actor_id,action,resource_id) values(cid,member_id_for(cid),'approve_member',mid);
end $$;
create function public.start_campaign(cid uuid,camp uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$ begin
  if not is_church_admin(cid) then raise exception 'unauthorized'; end if;
  perform 1 from campaigns where id=camp and church_id=cid and status='draft' for update; if not found then raise exception 'campaign unavailable'; end if;
  insert into campaign_participants select cid,camp,p.id from participants p where p.church_id=cid and p.active and ((p.member_id is not null and exists(select 1 from church_members m where m.id=p.member_id and m.status='approved')) or (p.child_id is not null and exists(select 1 from guardian_links g where g.child_id=p.child_id and g.status='approved'))) on conflict do nothing;
  insert into campaign_roster select cid,camp,gm.group_id,gm.participant_id from group_memberships gm join campaign_participants cp on cp.participant_id=gm.participant_id and cp.campaign_id=camp where gm.church_id=cid and gm.valid_to is null on conflict do nothing;
  update campaigns set status='active' where id=camp; insert into audit_events(church_id,actor_id,action,resource_id) values(cid,member_id_for(cid),'start_campaign',camp);
end $$;
create function public.complete_mission(mid uuid,pid uuid) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare m mission_definitions%rowtype; c campaigns%rowtype; member uuid; day date; pkey text; aid uuid; rec mission_completions%rowtype; zone text;
begin
  select * into m from mission_definitions where id=mid and active; if not found then raise exception 'mission unavailable'; end if;
  select * into c from campaigns where id=m.campaign_id and church_id=m.church_id and status='active' and now()>=start_at and now()<end_at;
  if not found or not can_record(m.church_id,pid) then raise exception 'unauthorized or unavailable'; end if;
  if c.kind='special' and not exists(select 1 from campaign_participants where campaign_id=c.id and participant_id=pid) then raise exception 'not eligible'; end if;
  member:=member_id_for(m.church_id); select timezone into zone from churches where id=m.church_id; day:=(now() at time zone zone)::date;
  pkey:=case m.repeat_period when 'once' then 'once' when 'weekly' then to_char(day,'IYYY-IW') else day::text end;
  -- 동일 참가자·미션·기간의 동시 요청을 트랜잭션 잠금으로 직렬화한다.
  perform pg_advisory_xact_lock(hashtextextended(mid::text||pid::text||pkey,0));
  select * into rec from mission_completions where mission_id=mid and participant_id=pid and period_key=pkey;
  if found then return jsonb_build_object('id',rec.id,'status',rec.status,'points',rec.credited_points,'alreadyRecorded',true); end if;
  insert into activity_events(church_id,participant_id,recorded_by,kind,local_date) values(m.church_id,pid,member,m.kind,day) returning id into aid;
  insert into mission_completions(church_id,mission_id,campaign_id,participant_id,recorded_by,activity_event_id,period_key,status,credited_points) values(m.church_id,mid,c.id,pid,member,aid,pkey,case when m.approval_required then 'pending'::completion_status else 'completed'::completion_status end,m.points) returning * into rec;
  return jsonb_build_object('id',rec.id,'status',rec.status,'points',rec.credited_points,'alreadyRecorded',false);
end $$;
create function public.decide_completion(completion uuid,new_status completion_status,reason text) returns void language plpgsql security definer set search_path=public,pg_temp as $$ declare r mission_completions%rowtype; begin select * into r from mission_completions where id=completion for update; if not found or not is_church_admin(r.church_id) then raise exception 'unauthorized'; end if; if new_status='pending' then raise exception 'invalid status'; end if; update mission_completions set status=new_status where id=completion; insert into mission_audit_events(church_id,completion_id,actor_id,action,reason) values(r.church_id,completion,member_id_for(r.church_id),new_status::text,reason); end $$;

create function public.group_ranking(camp uuid) returns table(group_id uuid,name text,eligible bigint,active bigint,total bigint,participation numeric,average numeric,rank bigint) language plpgsql security definer set search_path=public,pg_temp as $$ declare cid uuid; begin
 select church_id into cid from campaigns where id=camp; if cid is null or member_id_for(cid) is null then raise exception 'unauthorized'; end if;
 return query with p as(select mc.participant_id,sum(mc.credited_points)::bigint pts,count(*) cnt from mission_completions mc where mc.campaign_id=camp and mc.status='completed' group by mc.participant_id),g as(select r.group_id,gr.name,count(*) n,count(p.participant_id) a,coalesce(sum(p.pts),0)::bigint t from campaign_roster r join groups gr on gr.id=r.group_id left join p on p.participant_id=r.participant_id where r.campaign_id=camp group by r.group_id,gr.name),s as(select g.*,g.a::numeric/g.n*100 pct,g.t::numeric/g.n avg_pts from g where g.n>0) select s.group_id,s.name,s.n,s.a,s.t,s.pct,s.avg_pts,rank() over(order by s.pct desc,s.avg_pts desc) from s order by s.pct desc,s.avg_pts desc,s.name;
end $$;
create function public.person_ranking(camp uuid) returns table(participant_id uuid,nickname text,points bigint,rank bigint) language plpgsql security definer set search_path=public,pg_temp as $$ declare cid uuid;begin select church_id into cid from campaigns where id=camp; if cid is null or member_id_for(cid) is null then raise exception 'unauthorized';end if;return query with p as(select mc.participant_id,sum(mc.credited_points)::bigint pts from mission_completions mc where mc.campaign_id=camp and mc.status='completed' group by mc.participant_id) select p.participant_id,m.nickname,p.pts,rank() over(order by p.pts desc) from p join participants pp on pp.id=p.participant_id join church_members m on m.id=pp.member_id where m.ranking_opt_in and m.status='approved' and p.pts>0 order by p.pts desc,m.nickname;end $$;

-- 함수의 익명 실행을 금지한다. 사용자 직접 INSERT로 점수를 만들 수 없다.
do $$ declare f record; begin for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('member_id_for','is_church_admin','is_platform_admin','can_record','is_entry_author','can_read_entry','can_publish_interaction','request_join','approve_member','start_campaign','complete_mission','decide_completion','group_ranking','person_ranking') loop execute format('revoke execute on function %s from public,anon',f.signature);execute format('grant execute on function %s to authenticated',f.signature);end loop;end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('prayer-media','prayer-media',false,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
-- 객체 경로: 교회UUID/일지UUID/무작위파일명. 사진 열람은 일지 ACL에 종속.
create policy media_objects_read on storage.objects for select to authenticated using(bucket_id='prayer-media' and exists(select 1 from entry_media m where m.object_key=name and can_read_entry(m.entry_id)));
create policy media_objects_insert on storage.objects for insert to authenticated with check(bucket_id='prayer-media' and exists(select 1 from entry_media m where m.object_key=name and is_entry_author(m.entry_id)));
create policy media_objects_delete on storage.objects for delete to authenticated using(bucket_id='prayer-media' and exists(select 1 from entry_media m where m.object_key=name and is_entry_author(m.entry_id)));
commit;
