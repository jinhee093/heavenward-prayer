begin;

alter table public.mission_definitions add column verification text not null default 'manual'
  check (verification in ('manual','journal','bible_quiz','worship_online','worship_qr'));

-- Keep previously credited points and completions. Update future award rules only.
update public.mission_definitions set verification = 'journal', title = '묵상 일지', points = 20, approval_required = false
where kind = 'journal';
update public.mission_definitions set verification = 'bible_quiz', approval_required = false
where kind = 'bible';
update public.mission_definitions set verification = 'worship_qr', title = '현장 예배 참여',
  description = '예배당의 출석 QR을 카메라로 스캔하세요.', points = 20, repeat_period = 'daily', approval_required = false
where kind = 'service' and title in ('특별 예배 참여','현장 예배 참여');

create function public.ensure_verified_missions(cid uuid, camp uuid) returns void
language sql set search_path=public,pg_temp as $$
  insert into mission_definitions(church_id,campaign_id,title,description,kind,points,verification)
  select cid,camp,d.title,d.description,d.kind,d.points,d.verification
  from (values
    ('묵상 일지','묵상 일지를 저장하면 20점이 기록됩니다.','journal',20,'journal'),
    ('말씀 읽기','오늘의 말씀을 읽고 퀴즈를 맞히세요.','bible',5,'bible_quiz'),
    ('현장 예배 참여','예배당의 출석 QR을 카메라로 스캔하세요.','service',20,'worship_qr'),
    ('온라인 예배 참여','온라인 예배를 드린 뒤 참여를 기록하세요.','service',10,'worship_online')
  ) d(title,description,kind,points,verification)
  where not exists(select 1 from mission_definitions m where m.campaign_id=camp and m.active and m.verification=d.verification)
$$;
revoke all on function public.ensure_verified_missions(uuid,uuid) from public,anon,authenticated;
select public.ensure_verified_missions(c.church_id,c.id) from public.campaigns c where c.status in ('draft','active');

create function public.create_campaign_missions() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  perform ensure_verified_missions(new.church_id,new.id);
  return new;
end $$;
revoke all on function public.create_campaign_missions() from public,anon,authenticated;
create trigger campaign_default_verified_missions after insert on public.campaigns
for each row execute function public.create_campaign_missions();

create table public.daily_scripture_questions (
  id int primary key check (id between 0 and 2),
  reference text not null, reading_summary text not null, question text not null,
  choices text[] not null check (cardinality(choices)=3), answer int not null check (answer between 0 and 2)
);
alter table public.daily_scripture_questions enable row level security;
revoke all on public.daily_scripture_questions from anon,authenticated;
insert into public.daily_scripture_questions values
  (0,'마태복음 11:28–30','예수님은 무거운 짐으로 지친 사람들을 자신에게 부르시고 마음의 쉼을 약속하십니다.',
   '예수님은 무거운 짐을 지고 지친 사람들에게 무엇을 약속하시나요?',array['더 무거운 짐','마음의 쉼','높은 자리'],1),
  (1,'요한복음 5:2–9','예수님의 말씀을 들은 사람은 오랜 병에서 나아 일어나 걸었습니다.',
   '예수님은 병이 오래된 사람에게 무엇을 하라고 하셨나요?',array['일어나 자리를 들고 걷기','물결이 일기를 기다리기','친구들을 찾아가기'],0),
  (2,'이사야 41:10–14','하나님은 두려워하는 이들과 함께하며 손을 붙들어 도우시겠다고 말씀하십니다.',
   '하나님은 두려워하는 이들에게 무엇을 약속하시나요?',array['혼자 견디게 두시기','어려움을 숨기라고 하시기','함께하시고 도와주시기'],2);

create function public.today_scripture_quiz(cid uuid) returns jsonb
language sql stable security definer set search_path=public,pg_temp as $$
  select jsonb_build_object('id', q.id, 'reference', q.reference, 'summary', q.reading_summary,
    'question', q.question, 'choices', q.choices)
  from daily_scripture_questions q join churches c on c.id=cid
  where member_id_for(cid) is not null
    and q.id=mod(mod((now() at time zone c.timezone)::date-date '2026-12-01',3)+3,3)
$$;

create table public.worship_qr_sessions (
  id uuid primary key default gen_random_uuid(), church_id uuid not null,
  mission_id uuid not null, token_hash text not null unique,
  begins_at timestamptz not null, ends_at timestamptz not null check (ends_at > begins_at),
  foreign key (church_id,mission_id) references public.mission_definitions(church_id,id)
);
alter table public.worship_qr_sessions enable row level security;
revoke all on public.worship_qr_sessions from anon,authenticated;
create policy worship_code_admin on public.worship_qr_sessions for insert to authenticated
with check (is_church_admin(church_id) and exists (
  select 1 from mission_definitions m join campaigns c on c.id=m.campaign_id
  where m.id=mission_id and m.church_id=worship_qr_sessions.church_id and m.verification='worship_qr'
    and m.active and c.status in ('draft','active')
    and begins_at>=c.start_at and ends_at<=c.end_at and ends_at-begins_at<=interval '24 hours'
));
grant insert on public.worship_qr_sessions to authenticated;

alter function public.complete_mission(uuid,uuid) rename to record_mission_completion;
revoke all on function public.record_mission_completion(uuid,uuid) from public,anon,authenticated;

create function public.complete_mission(mid uuid,pid uuid) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not exists(select 1 from mission_definitions m where m.id=mid and m.verification='manual'
    and m.kind not in ('bible','journal','service')) then raise exception 'verification required'; end if;
  return record_mission_completion(mid,pid);
end $$;

create function public.complete_scripture_quiz(mid uuid,pid uuid,quiz_id int,choice int) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare the_church uuid; valid_answer int;
begin
  select m.church_id into the_church from mission_definitions m where m.id=mid and m.verification='bible_quiz';
  if the_church is null or not can_record(the_church,pid) then raise exception 'unauthorized'; end if;
  select q.answer into valid_answer from daily_scripture_questions q
  where q.id=quiz_id and q.id=(today_scripture_quiz(the_church)->>'id')::int;
  if valid_answer is null or choice is distinct from valid_answer then
    return jsonb_build_object('correct', false);
  end if;
  return record_mission_completion(mid,pid) || jsonb_build_object('correct',true);
end $$;

create function public.complete_journal_mission(entry_id uuid) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare entry prayer_entries%rowtype; mission uuid; participant uuid;
begin
  select * into entry from prayer_entries e where e.id=entry_id and e.status='active'
    and e.author_member_id=member_id_for(e.church_id);
  if not found then raise exception 'unauthorized'; end if;
  if not exists(select 1 from churches c where c.id=entry.church_id
    and (entry.created_at at time zone c.timezone)::date=(now() at time zone c.timezone)::date) then
    return null;
  end if;
  select p.id into participant from participants p where p.church_id=entry.church_id
    and p.member_id=entry.author_member_id and p.active;
  select m.id into mission from mission_definitions m join campaigns c on c.id=m.campaign_id
  where m.church_id=entry.church_id and m.verification='journal' and m.active
    and c.status='active' and now()>=c.start_at and now()<c.end_at
    and (c.kind<>'special' or exists(select 1 from campaign_participants cp where cp.campaign_id=c.id and cp.participant_id=participant))
  order by (c.kind='special') desc,c.start_at desc,c.id,m.id limit 1;
  if mission is null then return null; end if;
  return record_mission_completion(mission,participant);
end $$;

create function public.record_worship(mid uuid,pid uuid,required_mode text) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare m mission_definitions%rowtype; day date; existing record;
begin
  select * into m from mission_definitions d where d.id=mid and d.active and d.verification=required_mode;
  if not found or not can_record(m.church_id,pid) then raise exception 'unauthorized'; end if;
  select (now() at time zone c.timezone)::date into day from churches c where c.id=m.church_id;
  perform pg_advisory_xact_lock(hashtextextended(m.church_id::text||pid::text||day::text||'worship',0));
  select co.id,co.status,co.credited_points,d.verification into existing
  from mission_completions co join mission_definitions d on d.id=co.mission_id
  join activity_events a on a.id=co.activity_event_id
  where co.church_id=m.church_id and co.participant_id=pid and a.local_date=day
    and d.verification in ('worship_online','worship_qr') and co.status in ('completed','pending')
  order by co.created_at limit 1;
  if found then
    return jsonb_build_object('id',existing.id,'status',existing.status,'points',existing.credited_points,
      'alreadyRecorded',true,'otherMode',existing.verification<>required_mode);
  end if;
  return record_mission_completion(mid,pid);
end $$;
revoke all on function public.record_worship(uuid,uuid,text) from public,anon,authenticated;

create function public.complete_online_worship(mid uuid,pid uuid) returns jsonb
language sql security definer set search_path=public,pg_temp as $$
  select record_worship(mid,pid,'worship_online')
$$;

create function public.scan_worship_qr(church_slug text,token text) returns jsonb
language plpgsql security definer set search_path=public,extensions,pg_temp as $$
declare cid uuid; mid uuid; pid uuid;
begin
  if token is null or token !~ '^[0-9a-f]{64}$' then raise exception 'invalid QR'; end if;
  select c.id into cid from churches c where c.slug=church_slug and c.active;
  if cid is null or member_id_for(cid) is null then raise exception 'participation required'; end if;
  select s.mission_id into mid from worship_qr_sessions s
  where s.church_id=cid and s.token_hash=encode(digest(token,'sha256'),'hex')
    and now()>=s.begins_at and now()<s.ends_at;
  if mid is null then raise exception 'QR outside attendance window'; end if;
  select p.id into pid from participants p where p.church_id=cid and p.member_id=member_id_for(cid) and p.active;
  if pid is null then raise exception 'participation required'; end if;
  return record_worship(mid,pid,'worship_qr');
end $$;

revoke execute on function public.complete_mission(uuid,uuid), public.today_scripture_quiz(uuid),
  public.complete_scripture_quiz(uuid,uuid,int,int), public.complete_journal_mission(uuid),
  public.complete_online_worship(uuid,uuid), public.scan_worship_qr(text,text) from public,anon;
grant execute on function public.complete_mission(uuid,uuid), public.today_scripture_quiz(uuid),
  public.complete_scripture_quiz(uuid,uuid,int,int), public.complete_journal_mission(uuid),
  public.complete_online_worship(uuid,uuid), public.scan_worship_qr(text,text) to authenticated;

commit;
