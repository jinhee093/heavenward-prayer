begin;
alter function public.competition_scores(uuid,date,date) rename to competition_score_data;
revoke all on function public.competition_score_data(uuid,date,date) from public,anon,authenticated;

create function public.competition_scores(cid uuid, from_day date, until_day date)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not is_church_admin(cid) then raise exception 'unauthorized'; end if;
  return competition_score_data(cid,from_day,until_day);
end $$;

create function public.competition_rankings(cid uuid, from_day date, until_day date)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare score_data jsonb;
begin
  score_data:=competition_score_data(cid,from_day,until_day);
  return jsonb_build_object(
    'teams',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'name',r.name,'rank',r.rank) order by r.rank,r.name)
      from (select t.id,t.name,rank() over(order by t.active::numeric/t.eligible desc,t.points::numeric/t.eligible desc) as rank
        from jsonb_to_recordset(score_data->'teams') as t(id uuid,name text,eligible bigint,active bigint,points bigint)
        where t.eligible>0) r),'[]'::jsonb),
    'people',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'name',r.name,'rank',r.rank) order by r.rank,r.name)
      from (select p.id,p.name,rank() over(order by p.points desc) as rank
        from jsonb_to_recordset(score_data->'people') as p(id uuid,name text,points bigint)) r),'[]'::jsonb));
end $$;

revoke execute on function public.group_ranking(uuid),public.person_ranking(uuid) from public,anon,authenticated;
revoke execute on function public.competition_scores(uuid,date,date),public.competition_rankings(uuid,date,date) from public,anon;
grant execute on function public.competition_scores(uuid,date,date),public.competition_rankings(uuid,date,date) to authenticated;
commit;
