begin;

-- Keep legacy memberships for shared journals and existing links, but new QR joins are team-free.
create or replace function public.qr_join_info(church_slug text, invite_code text)
returns jsonb language sql stable security definer set search_path=public,extensions,pg_temp as $$
  select jsonb_build_object('churchName', c.name)
  from churches c join church_invites i on i.church_id = c.id
  where c.slug = church_slug and c.active and i.join_mode = 'qr'
    and invite_code ~ '^[0-9a-f]{32}$'
    and i.code_hash = encode(digest(invite_code,'sha256'),'hex')
    and i.expires_at > now() and i.remaining_uses > 0
$$;

create function public.join_team_event(church_slug text, invite_code text, chosen_name text)
returns text language sql security definer set search_path=public,extensions,pg_temp as $$
  select join_with_qr(church_slug, invite_code, chosen_name, null, null)
$$;
revoke execute on function public.join_with_qr(text,text,text,uuid,uuid) from authenticated;
revoke execute on function public.join_team_event(text,text,text) from public,anon;
grant execute on function public.join_team_event(text,text,text) to authenticated;

create function public.assign_competition_team(cid uuid, pid uuid, gid uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare
  changed_at timestamptz;
  current_membership group_memberships%rowtype;
begin
  if not is_church_admin(cid) then raise exception 'unauthorized'; end if;
  perform 1 from participants p join church_members m on m.id = p.member_id
  where p.church_id = cid and p.id = pid and p.active and m.status = 'approved'
  for update of p;
  if not found then raise exception 'invalid participant'; end if;
  if gid is not null and not exists (
    select 1 from groups g where g.id = gid and g.church_id = cid and g.kind = '팀' and g.active
  ) then raise exception 'invalid team'; end if;
  select gm.* into current_membership from group_memberships gm join groups g on g.id = gm.group_id
  where gm.church_id = cid and gm.participant_id = pid and gm.valid_to is null and g.kind = '팀';
  if current_membership.group_id is not distinct from gid then return; end if;
  changed_at := clock_timestamp();
  update group_memberships set valid_to = changed_at where id = current_membership.id;
  if gid is not null then
    insert into group_memberships(church_id,group_id,participant_id,valid_from)
    values(cid,gid,pid,changed_at);
  end if;
end $$;

create function public.competition_scores(cid uuid, from_day date, until_day date)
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
    select mc.participant_id, mc.credited_points, mc.created_at
    from mission_completions mc
    join activity_events a on a.id = mc.activity_event_id and a.church_id = mc.church_id
    where mc.church_id = cid and mc.status = 'completed'
      and a.local_date >= from_day and a.local_date < until_day
  ), team_members as (
    select gm.group_id, gm.participant_id, gm.valid_from, gm.valid_to
    from group_memberships gm join groups g on g.id = gm.group_id
    where gm.church_id = cid and g.kind = '팀'
      and gm.valid_from < (until_day::timestamp at time zone 'Asia/Seoul')
      and (gm.valid_to is null or gm.valid_to > (from_day::timestamp at time zone 'Asia/Seoul'))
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
    'teams', coalesce((select jsonb_agg(t) from team_totals t), '[]'::jsonb),
    'people', coalesce((select jsonb_agg(p) from individual_points p), '[]'::jsonb),
    'members', coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.nickname, 'teamId', tp.group_id, 'points', tp.points))
      from team_points tp join people p on p.id = tp.participant_id
      where admin or p.ranking_opt_in), '[]'::jsonb)
  ) into result;
  return result;
end $$;

revoke execute on function public.assign_competition_team(uuid,uuid,uuid),
  public.competition_scores(uuid,date,date) from public,anon;
grant execute on function public.assign_competition_team(uuid,uuid,uuid),
  public.competition_scores(uuid,date,date) to authenticated;
commit;
