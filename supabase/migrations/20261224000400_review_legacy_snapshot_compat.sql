-- Keep M5 snapshots editable during their existing review window after M6 adds Social counts.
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
        'goals_moved','goals_neglected','wins_count'])
      or (v_entry ? 'people_contacted_in_rhythm') <> (v_entry ? 'people_overdue')
      or (tg_op = 'INSERT' and not (v_entry ?& array['people_contacted_in_rhythm','people_overdue']))
      or jsonb_typeof(v_entry->'life_area_id') <> 'string' then
      raise exception 'Review snapshot must contain counts only' using errcode = '23514';
    end if;
    foreach v_count_key in array array['tasks_completed','tasks_open_overdue','habit_done','habit_target',
      'goals_moved','goals_neglected','wins_count','people_contacted_in_rhythm','people_overdue'] loop
      if v_entry ? v_count_key and (jsonb_typeof(v_entry->v_count_key) <> 'number'
        or (v_entry->>v_count_key)::numeric < 0
        or (v_entry->>v_count_key)::numeric <> trunc((v_entry->>v_count_key)::numeric)) then
        raise exception 'Review snapshot must contain counts only' using errcode = '23514';
      end if;
    end loop;
    perform (v_entry->>'life_area_id')::uuid;
  end loop;
  return new;
end;
$$;
