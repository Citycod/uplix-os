-- M6: freeze Social counts in review snapshots without private labels or notes.
create or replace function public.save_weekly_review(
  p_week_start date, p_went_well text, p_avoided text, p_change_next text
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_timezone text;
  v_today date;
  v_review_id uuid;
  v_snapshot jsonb;
begin
  select wm.workspace_id, w.timezone into v_workspace_id, v_timezone
  from public.workspace_members wm join public.workspaces w on w.id = wm.workspace_id
  where wm.user_id = (select auth.uid()) order by wm.created_at limit 1;
  if v_workspace_id is null then raise exception 'Workspace membership required' using errcode = '42501'; end if;
  if p_week_start is null or extract(isodow from p_week_start) <> 1 then
    raise exception 'Review week must start on Monday' using errcode = '22023';
  end if;
  v_today := (now() at time zone v_timezone)::date;
  if p_week_start > v_today or v_today >= p_week_start + 14 then
    raise exception 'Review week is outside its editable period' using errcode = '55000';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_workspace_id::text), hashtext(p_week_start::text));
  select jsonb_agg(jsonb_build_object(
    'life_area_id', s.life_area_id, 'tasks_completed', s.tasks_completed,
    'tasks_open_overdue', s.tasks_open_overdue, 'habit_done', s.habit_done, 'habit_target', s.habit_target,
    'goals_moved', s.goals_moved, 'goals_neglected', s.goals_neglected, 'wins_count', s.wins_count,
    'people_contacted_in_rhythm', s.people_contacted_in_rhythm, 'people_overdue', s.people_overdue
  ) order by s.life_area_id) into v_snapshot
  from public.weekly_stats(p_week_start) s where s.workspace_id = v_workspace_id;
  insert into public.weekly_reviews(workspace_id, week_start, stats_snapshot, went_well, avoided, change_next)
  values (v_workspace_id, p_week_start, coalesce(v_snapshot, '[]'::jsonb), coalesce(p_went_well, ''), coalesce(p_avoided, ''), coalesce(p_change_next, ''))
  on conflict (workspace_id, week_start) do update set
    went_well = excluded.went_well, avoided = excluded.avoided, change_next = excluded.change_next,
    updated_at = now()
  returning id into v_review_id;
  return v_review_id;
end;
$$;
revoke all on function public.save_weekly_review(date, text, text, text) from public, anon;
grant execute on function public.save_weekly_review(date, text, text, text) to authenticated;

create or replace function public.validate_weekly_review_write()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_workspace_id uuid;
  v_week_start date;
  v_timezone text;
  v_today date;
  v_entry jsonb;
  v_count_key text;
begin
  if tg_op = 'DELETE' then
    v_workspace_id := old.workspace_id; v_week_start := old.week_start;
  else
    v_workspace_id := new.workspace_id; v_week_start := new.week_start;
  end if;
  select w.timezone into v_timezone from public.workspaces w where w.id = v_workspace_id;
  v_today := (now() at time zone v_timezone)::date;
  if v_today >= v_week_start + 14 then raise exception 'Weekly review is locked' using errcode = '55000'; end if;
  if tg_op = 'DELETE' then return old; end if;
  if v_week_start > v_today then raise exception 'Review week cannot be in the future' using errcode = '22023'; end if;
  if tg_op = 'UPDATE' and new.stats_snapshot is distinct from old.stats_snapshot then
    raise exception 'Review stats snapshot is frozen' using errcode = '55000';
  end if;
  if jsonb_typeof(new.stats_snapshot) <> 'array' then
    raise exception 'Review snapshot must contain counts only' using errcode = '23514';
  end if;
  for v_entry in select value from jsonb_array_elements(new.stats_snapshot) loop
    if jsonb_typeof(v_entry) <> 'object'
      or v_entry - array['life_area_id','tasks_completed','tasks_open_overdue','habit_done','habit_target',
        'goals_moved','goals_neglected','wins_count','people_contacted_in_rhythm','people_overdue'] <> '{}'::jsonb
      or not (v_entry ?& array['life_area_id','tasks_completed','tasks_open_overdue','habit_done','habit_target',
        'goals_moved','goals_neglected','wins_count','people_contacted_in_rhythm','people_overdue'])
      or jsonb_typeof(v_entry->'life_area_id') <> 'string' then
      raise exception 'Review snapshot must contain counts only' using errcode = '23514';
    end if;
    foreach v_count_key in array array['tasks_completed','tasks_open_overdue','habit_done','habit_target',
      'goals_moved','goals_neglected','wins_count','people_contacted_in_rhythm','people_overdue'] loop
      if jsonb_typeof(v_entry->v_count_key) <> 'number' or (v_entry->>v_count_key)::numeric < 0
        or (v_entry->>v_count_key)::numeric <> trunc((v_entry->>v_count_key)::numeric) then
        raise exception 'Review snapshot must contain counts only' using errcode = '23514';
      end if;
    end loop;
    perform (v_entry->>'life_area_id')::uuid;
  end loop;
  return new;
end;
$$;
