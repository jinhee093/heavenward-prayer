begin;
alter table public.daily_scripture_questions add column supplementary jsonb;
update public.daily_scripture_questions set supplementary = '[{"question":"예수님은 자신의 마음이 어떠하다고 말씀하셨나요?","choices":["온유하고 겸손하다","높고 자랑스럽다","엄하고 냉정하다"],"answer":0},{"question":"예수님은 자신의 짐이 어떠하다고 말씀하셨나요?","choices":["무겁다","가볍다","끝이 없다"],"answer":1}]'::jsonb where id=0;
update public.daily_scripture_questions set supplementary = '[{"question":"오래 앓던 사람은 몇 년 동안 병을 앓았나요?","choices":["삼 년","열두 해","삼십팔 년"],"answer":2},{"question":"예수님의 말씀을 들은 뒤 그 사람은 어떻게 되었나요?","choices":["나아서 자리를 들고 걸었다","계속 누워 기다렸다","다른 못으로 갔다"],"answer":0}]'::jsonb where id=1;
update public.daily_scripture_questions set supplementary = '[{"question":"하나님은 두려워하지 말라고 하시며 무엇을 약속하셨나요?","choices":["너와 함께하겠다","멀리 떠나겠다","혼자 힘으로 견뎌라"],"answer":0},{"question":"하나님은 무엇으로 붙들겠다고 하셨나요?","choices":["쇠사슬","의로운 오른손","나무 지팡이"],"answer":1}]'::jsonb where id=2;
alter table public.daily_scripture_questions alter column supplementary set not null;
alter table public.daily_scripture_questions add check (jsonb_typeof(supplementary)='array' and jsonb_array_length(supplementary)=2);

create or replace function public.today_scripture_quiz(cid uuid) returns jsonb
language sql stable security definer set search_path=public,pg_temp as $$
  select jsonb_build_object('id',q.id,'reference',q.reference,'summary',q.reading_summary,'question',q.question,'choices',q.choices,
    'extra',(select jsonb_agg(x.item-'answer' order by x.ordinality)
      from jsonb_array_elements(q.supplementary) with ordinality as x(item,ordinality)))
  from daily_scripture_questions q join churches c on c.id=cid
  where member_id_for(cid) is not null
    and q.id=mod(mod((now() at time zone c.timezone)::date-date '2026-12-01',3)+3,3)
$$;

create function public.complete_scripture_quiz_set(mid uuid,pid uuid,quiz_id int,answers int[]) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare the_church uuid; expected int[];
begin
  select m.church_id into the_church from mission_definitions m where m.id=mid and m.verification='bible_quiz';
  if the_church is null or not can_record(the_church,pid) then raise exception 'unauthorized'; end if;
  select array[q.answer,(q.supplementary->0->>'answer')::int,(q.supplementary->1->>'answer')::int] into expected
    from daily_scripture_questions q where q.id=quiz_id and q.id=(today_scripture_quiz(the_church)->>'id')::int;
  if expected is null or answers is distinct from expected then
    return jsonb_build_object('correct',false);
  end if;
  return record_mission_completion(mid,pid) || jsonb_build_object('correct',true);
end $$;

revoke execute on function public.complete_scripture_quiz(uuid,uuid,int,int) from public,anon,authenticated;
revoke execute on function public.complete_scripture_quiz_set(uuid,uuid,int,int[]) from public,anon;
grant execute on function public.complete_scripture_quiz_set(uuid,uuid,int,int[]) to authenticated;
notify pgrst, 'reload schema';
commit;
