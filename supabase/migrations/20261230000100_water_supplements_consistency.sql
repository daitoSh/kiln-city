alter table public.profiles add column water_goal integer check (water_goal between 1000 and 5000);

create table public.water (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  ml integer not null default 0 check (ml between 0 and 10000),
  primary key (user_id, day)
);

create table public.supplements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  dose text not null default '' check (char_length(dose) <= 30),
  n jsonb not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.supplements (user_id);

create table public.supplement_logs (
  supplement_id uuid not null references public.supplements on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  n jsonb not null default '{}',
  primary key (supplement_id, day)
);
create index on public.supplement_logs (user_id, day);

alter table public.water enable row level security;
alter table public.supplements enable row level security;
alter table public.supplement_logs enable row level security;
revoke all on public.water, public.supplements, public.supplement_logs from anon, authenticated;
grant select, insert (name, dose, n), update (active) on public.supplements to authenticated;
grant update (water_goal) on public.profiles to authenticated;
create policy own on public.supplements to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create function game.guard_supplement() returns trigger
language plpgsql set search_path = '' as $$
declare
  k text;
  v jsonb;
begin
  if jsonb_typeof(new.n) <> 'object' then raise exception 'Bad nutrient data.'; end if;
  for k, v in select * from jsonb_each(new.n) loop
    if k not in ('calcium','iron','magnesium','zinc','vita','vitc','vitd','b1','b2','b3','b6','folate','b12')
       or jsonb_typeof(v) <> 'number' or v::text::numeric < 0 or v::text::numeric > 10000 then
      raise exception 'Check the amounts on the label.';
    end if;
  end loop;
  if (select count(*) from public.supplements where user_id = new.user_id and active) >= 20 then raise exception 'You can keep up to 20 supplements.'; end if;
  return new;
end $$;
create trigger guard_supplement before insert on public.supplements for each row execute function game.guard_supplement();

create function public.add_water(d date, amount integer) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  total integer;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if d is null or d > game.today(uid) then raise exception 'That day has not happened yet.'; end if;
  if amount is null or amount not between -2000 and 2000 or amount = 0 then raise exception 'Add up to 2,000 ml at a time.'; end if;
  insert into public.water as w (user_id, day, ml) values (uid, d, greatest(amount, 0))
  on conflict (user_id, day) do update set ml = least(greatest(w.ml + amount, 0), 10000)
  returning ml into total;
  return total;
end $$;

create function public.take_supplement(supplement uuid, d date, taken boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if d is null or d > game.today(uid) then raise exception 'That day has not happened yet.'; end if;
  if taken then
    insert into public.supplement_logs (supplement_id, user_id, day, n)
    select id, uid, d, n from public.supplements where id = supplement and user_id = uid
    on conflict do nothing;
  else
    delete from public.supplement_logs where supplement_id = supplement and user_id = uid and day = d;
  end if;
end $$;

create function public.consistency() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('day', day, 'level', case
      when meals >= 3 and exists (select 1 from public.xp_events x where x.user_id = auth.uid() and x.day = l.day and x.kind = 'protein') then 4
      else least(meals, 3) end) order by day), '[]')
  from (select day, count(distinct meal) meals from public.logs
        where user_id = auth.uid() and not late and day > game.today(auth.uid()) - 378 group by day) l
$$;

do $$
declare
  edits text[][] := array[
    ['game.targets(uuid)', '''b12'', 2.2)', '''b12'', 2.2, ''water'', coalesce(p.water_goal, least(greatest(round(p.weight_kg * 30 / 50) * 50, 1500), 3500)
        + least((select coalesce(sum(minutes), 0) from public.workouts where user_id = uid and day = today), 180) / 15 * 100))'],
    ['game.quest_value(uuid,date,text)', '    else game.day_sum(uid, d, metric) end;', '    when ''water'' then (select coalesce(sum(ml), 0) from public.water where user_id = uid and day = d)
    else game.day_sum(uid, d, metric) end;'],
    ['public.home(date)', '    ''level'', game.level(', '    ''water'', coalesce((select ml from public.water where user_id = uid and day = d), 0),
    ''supplements'', coalesce((select jsonb_agg(jsonb_build_object(''id'', s.id, ''name'', s.name, ''dose'', s.dose, ''n'', coalesce(sl.n, s.n), ''taken'', sl.day is not null, ''active'', s.active) order by s.created_at)
      from public.supplements s left join public.supplement_logs sl on sl.supplement_id = s.id and sl.day = d where s.user_id = uid and (s.active or sl.day is not null)), ''[]''),
    ''level'', game.level('],
    ['public.history(integer)', 'from public.logs l, jsonb_each_text(l.n) e where l.user_id = auth.uid() and l.day between', 'from (select user_id, day, n from public.logs union all select user_id, day, n from public.supplement_logs) l, jsonb_each_text(l.n) e where l.user_id = auth.uid() and l.day between']
  ];
  i int;
  src text;
begin
  for i in 1..array_length(edits, 1) loop
    src := pg_get_functiondef(edits[i][1]::regprocedure);
    if position(edits[i][2] in src) = 0 then raise exception 'Could not update %', edits[i][1]; end if;
    execute replace(src, edits[i][2], edits[i][3]);
  end loop;
end $$;

create trigger touch after insert or update or delete on public.water for each row execute function game.touch();

insert into public.quests (id, title, metric, goal, pinned) values ('water', 'Drink your water', 'water', 0, false);

revoke execute on function game.guard_supplement(), public.add_water(date, integer), public.take_supplement(uuid, date, boolean), public.consistency() from public, anon, authenticated;
grant execute on function public.add_water(date, integer), public.take_supplement(uuid, date, boolean), public.consistency() to authenticated;
