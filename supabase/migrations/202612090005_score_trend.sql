begin;

create or replace function public.competition_scores(cid uuid, from_day date, until_day date)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare
  admin boolean;
  result jsonb;
begin
  if member_id_for(cid) is null then raise exception 'unauthorized'; end if;
  if from_day is null or until_day is null or until_day <= from_day or until_day - from_day > 366
  then raise exception 'invalid date range'; end if;
  admin := is_church_admin(cid);

  with scored as (
    select mc.participant_id, mc.credited_points, mc.created_at, a.local_date, m.title as mission
    from mission_completions mc
    join activity_events a on a.id = mc.activity_event_id and a.church_id = mc.church_id
    join mission_definitions m on m.id = mc.mission_id and m.church_id = mc.church_id
    where mc.church_id = cid and mc.status = 'completed'
      and a.local_date >= from_day and a.local_date < until_day
  ), team_members as (
    select gm.group_id, gm.participant_id, gm.valid_from, gm.valid_to
    from group_memberships gm join groups g on g.id = gm.group_id
    where gm.church_id = cid and g.kind = '팀'
      and gm.valid_from < (until_day::timestamp at time zone 'Asia/Seoul')
      and (gm.valid_to is null or gm.valid_to > (from_day::timestamp at time zone 'Asia/Seoul'))
  ), team_history as (
    select tm.group_id, tm.participant_id, s.local_date, sum(s.credited_points) as points
    from team_members tm join scored s on s.participant_id = tm.participant_id
      and s.created_at >= tm.valid_from and (tm.valid_to is null or s.created_at < tm.valid_to)
    group by tm.group_id, tm.participant_id, s.local_date
  ), team_days as (
    select th.group_id as id, th.local_date as date, sum(th.points) as points
    from team_history th group by th.group_id, th.local_date
  ), team_points as (
    select tm.group_id, tm.participant_id, coalesce(sum(s.credited_points),0) as points,
      count(s.participant_id) > 0 as participated
    from team_members tm left join scored s on s.participant_id = tm.participant_id
      and s.created_at >= tm.valid_from and (tm.valid_to is null or s.created_at < tm.valid_to)
    group by tm.group_id, tm.participant_id
  ), team_totals as (
    select g.id, g.name, count(tp.participant_id) as eligible,
      count(*) filter (where tp.participated) as active, coalesce(sum(tp.points),0) as points
    from groups g left join team_points tp on tp.group_id = g.id
    where g.church_id = cid and g.kind = '팀' and (g.active or tp.participant_id is not null)
    group by g.id, g.name
  ), people as (
    select p.id, m.nickname, m.ranking_opt_in
    from participants p join church_members m on m.id = p.member_id
    where p.church_id = cid and m.status = 'approved'
  ), individual_points as (
    select p.id, p.nickname as name, sum(s.credited_points) as points
    from people p join scored s on s.participant_id = p.id
    where admin or p.ranking_opt_in
    group by p.id, p.nickname
  )
  select jsonb_build_object(
    'dailyTeams', coalesce((select jsonb_agg(jsonb_build_object(
      'id', td.id, 'date', td.date, 'points', td.points, 'name', g.name))
      from team_days td join groups g on g.id = td.id), '[]'::jsonb),
    'dailyMembers', coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.nickname, 'teamId', th.group_id, 'date', th.local_date, 'points', th.points))
      from team_history th join people p on p.id = th.participant_id
      where admin or p.ranking_opt_in), '[]'::jsonb),
    'dailyPeople', coalesce((select jsonb_agg(jsonb_build_object(
      'id', d.id, 'name', d.nickname, 'date', d.local_date, 'mission', d.mission, 'points', d.points))
      from (select p.id, p.nickname, s.local_date, s.mission, sum(s.credited_points) as points
        from scored s join people p on p.id = s.participant_id
        where admin or p.ranking_opt_in group by p.id, p.nickname, s.local_date, s.mission) d), '[]'::jsonb),
    'teams', coalesce((select jsonb_agg(t) from team_totals t), '[]'::jsonb),
    'people', coalesce((select jsonb_agg(p) from individual_points p), '[]'::jsonb),
    'members', coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.nickname, 'teamId', tp.group_id, 'points', tp.points))
      from team_points tp join people p on p.id = tp.participant_id
      where admin or p.ranking_opt_in), '[]'::jsonb)
  ) into result;
  return result;
end $$;

commit;
