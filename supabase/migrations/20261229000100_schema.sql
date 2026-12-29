create schema if not exists game;
revoke all on schema game from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  sex text not null check (sex in ('m', 'f')),
  birth date not null,
  height_cm numeric not null check (height_cm between 120 and 230),
  weight_kg numeric not null check (weight_kg between 30 and 300),
  activity smallint not null check (activity between 1 and 4),
  goal text not null check (goal in ('lose', 'maintain', 'gain')),
  target_kg numeric check (target_kg between 30 and 300),
  target_date date,
  diet smallint not null default 0 check (diet between 0 and 2),
  tz text not null default 'Asia/Kolkata',
  game_on boolean not null default true,
  sound_on boolean not null default true,
  board_on boolean not null default false,
  theme text not null default 'alert',
  gear text,
  code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  created_at timestamptz not null default now()
);

create table public.foods (
  id text primary key default gen_random_uuid()::text,
  owner uuid references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  alt text not null default '',
  cat text not null,
  unit text not null default 'serving',
  unit_g numeric not null check (unit_g > 0 and unit_g <= 3000),
  diet smallint not null default 0 check (diet between 0 and 2),
  src text not null,
  barcode text,
  n jsonb not null
);
create index on public.foods (owner);

create table public.logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  meal text not null check (meal in ('breakfast', 'lunch', 'snack', 'dinner')),
  food_id text references public.foods on delete set null,
  name text not null default '',
  grams numeric not null check (grams > 0 and grams <= 5000),
  n jsonb not null default '{}',
  kcal numeric not null default 0,
  protein numeric not null default 0,
  late boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.logs (user_id, day);

create table public.weights (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  kg numeric not null check (kg between 30 and 300),
  primary key (user_id, day)
);

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  kind text not null check (char_length(kind) between 1 and 30),
  minutes integer not null check (minutes between 5 and 600)
);
create index on public.workouts (user_id, day);

create table public.xp_rules (
  kind text primary key,
  label text not null,
  xp integer not null,
  sparks integer not null,
  daily_cap integer not null default 1,
  damage integer not null default 0
);

create table public.quests (
  id text primary key,
  title text not null,
  metric text not null,
  goal numeric not null,
  pinned boolean not null default false,
  active boolean not null default true
);

create table public.user_quests (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  quest_id text not null references public.quests,
  progress numeric not null default 0,
  goal numeric not null default 1,
  done boolean not null default false,
  primary key (user_id, day, quest_id)
);

create table public.xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  kind text not null references public.xp_rules,
  ref text not null,
  xp integer not null,
  sparks integer not null,
  damage integer not null,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index on public.xp_events (user_id, day);

create table public.awards (
  id text primary key,
  rarity text not null check (rarity in ('common', 'rare', 'epic', 'legendary', 'mythic')),
  title text not null,
  how text not null,
  hint text,
  hidden boolean not null default false,
  rule jsonb not null,
  sort integer not null
);

create table public.user_awards (
  user_id uuid not null references auth.users on delete cascade,
  award_id text not null references public.awards,
  seq integer not null,
  earned_at timestamptz not null default now(),
  seen boolean not null default false,
  primary key (user_id, award_id),
  unique (award_id, seq)
);

create table public.districts (
  id text primary key,
  sort integer not null unique,
  name text not null,
  cost integer not null check (cost > 0),
  chapter text not null,
  story text not null,
  unlock_kind text not null check (unlock_kind in ('theme', 'gear')),
  unlock_id text not null,
  unlock_name text not null
);

create table public.user_districts (
  user_id uuid not null references auth.users on delete cascade,
  district_id text not null references public.districts,
  cost integer not null,
  restored_at timestamptz not null default now(),
  primary key (user_id, district_id)
);

create table public.bosses (
  id text primary key,
  sort integer not null unique,
  name text not null,
  intro text not null,
  hp integer not null check (hp > 0)
);

create table public.user_bosses (
  user_id uuid not null references auth.users on delete cascade,
  week date not null,
  boss_id text not null references public.bosses,
  hp integer not null,
  damage integer not null default 0,
  beaten_at timestamptz,
  primary key (user_id, week)
);

create table public.friends (
  from_id uuid not null references auth.users on delete cascade,
  to_id uuid not null references auth.users on delete cascade,
  accepted boolean not null default false,
  primary key (from_id, to_id),
  check (from_id <> to_id)
);

create table public.scans (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.scans (user_id, created_at);

create function game.today(uid uuid) returns date
language sql stable set search_path = '' as $$
  select (now() at time zone coalesce((select tz from public.profiles where id = uid), 'Asia/Kolkata'))::date
$$;

create function game.guard_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform now() at time zone new.tz;
  if new.birth > (now() at time zone new.tz)::date - interval '18 years' then
    raise exception 'Kiln City sets calorie goals for adults only (18+).';
  end if;
  if new.birth < date '1900-01-01' then raise exception 'Check your date of birth.'; end if;
  if new.goal = 'maintain' then new.target_kg := null; new.target_date := null; end if;
  if new.goal <> 'maintain' and new.target_kg is null then raise exception 'Set a goal weight.'; end if;
  if new.goal = 'lose' and new.target_kg >= new.weight_kg then raise exception 'Your goal weight must be below your current weight.'; end if;
  if new.goal = 'gain' and new.target_kg <= new.weight_kg then raise exception 'Your goal weight must be above your current weight.'; end if;
  return new;
end $$;
create trigger guard_profile before insert or update of birth, tz, goal, target_kg, target_date on public.profiles
  for each row execute function game.guard_profile();

create function game.first_weight() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.weights (user_id, day, kg) values (new.id, game.today(new.id), new.weight_kg)
  on conflict (user_id, day) do update set kg = excluded.kg;
  return new;
end $$;
create trigger first_weight after insert on public.profiles for each row execute function game.first_weight();

create function game.sync_weight() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := coalesce(new.user_id, old.user_id);
  k numeric;
begin
  select kg into k from public.weights where user_id = uid order by day desc limit 1;
  if k is not null then
    update public.profiles set weight_kg = k where id = uid and weight_kg <> k;
  end if;
  return null;
end $$;
create trigger sync_weight after insert or update or delete on public.weights for each row execute function game.sync_weight();

create function game.guard_day() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.day > game.today(new.user_id) then raise exception 'That day has not happened yet.'; end if;
  return new;
end $$;
create trigger guard_weight before insert or update on public.weights for each row execute function game.guard_day();
create trigger guard_workout before insert or update on public.workouts for each row execute function game.guard_day();

create function game.guard_food() returns trigger
language plpgsql set search_path = '' as $$
declare
  k text;
  v jsonb;
begin
  if new.owner is null then return new; end if;
  if jsonb_typeof(new.n) <> 'object' then raise exception 'Bad nutrient data.'; end if;
  for k, v in select * from jsonb_each(new.n) loop
    if k not in ('kcal','protein','carbs','fat','fibre','sugar','satfat','calcium','iron','magnesium','phosphorus','potassium','sodium','zinc','vitc','b1','b2','b3','b6','folate','b12','vita','vitd')
       or jsonb_typeof(v) <> 'number' or v::text::numeric < 0 or v::text::numeric > 50000 then
      raise exception 'Bad nutrient value for %.', k;
    end if;
  end loop;
  if not new.n ?& array['kcal','protein','carbs','fat'] then raise exception 'Calories, protein, carbs and fat are required.'; end if;
  if (new.n->>'kcal')::numeric > 905 or (new.n->>'protein')::numeric + (new.n->>'carbs')::numeric + (new.n->>'fat')::numeric > 105 then
    raise exception 'Those values are more than 100 g of food can hold.';
  end if;
  return new;
end $$;
create trigger guard_food before insert or update on public.foods for each row execute function game.guard_food();

create function game.fill_log() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  f public.foods;
  today date;
begin
  if tg_op = 'UPDATE' then
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;
  today := game.today(new.user_id);
  if new.day > today then raise exception 'That day has not happened yet.'; end if;
  if tg_op = 'INSERT' or new.day <> old.day then
    new.late := new.day < today - 1;
  else
    new.late := old.late;
  end if;
  if new.food_id is null then
    if tg_op = 'INSERT' then raise exception 'Pick a food first.'; end if;
    new.name := old.name;
    select coalesce(jsonb_object_agg(e.key, round(e.value::numeric * new.grams / old.grams, 4)), '{}') into new.n from jsonb_each_text(old.n) e;
  else
    select * into f from public.foods where id = new.food_id and (owner is null or owner = new.user_id);
    if not found then raise exception 'Food not found.'; end if;
    new.name := f.name;
    select coalesce(jsonb_object_agg(e.key, round(e.value::numeric * new.grams / 100, 4)), '{}') into new.n from jsonb_each_text(f.n) e;
  end if;
  new.kcal := coalesce((new.n->>'kcal')::numeric, 0);
  new.protein := coalesce((new.n->>'protein')::numeric, 0);
  return new;
end $$;
create trigger fill_log before insert or update on public.logs for each row execute function game.fill_log();

create function game.targets(uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  p public.profiles;
  today date := game.today(uid);
  age int;
  bmr numeric;
  formula numeric;
  tdee numeric;
  measured boolean := false;
  days int;
  span int;
  avg_in numeric;
  slope numeric;
  delta numeric := 0;
  wanted numeric := 0;
  floor_k numeric;
  goal_k numeric;
  m numeric;
  ref_kg numeric;
  protein numeric;
  fat numeric;
  notes text[] := '{}';
  eta date;
  male boolean;
begin
  select * into p from public.profiles where id = uid;
  if not found then return null; end if;
  male := p.sex = 'm';
  m := p.height_cm / 100;
  age := extract(year from age(today, p.birth));
  bmr := .9 * case
    when male and age < 30 then 15.057 * p.weight_kg + 692.2
    when male and age < 60 then 11.472 * p.weight_kg + 873.1
    when male then 11.711 * p.weight_kg + 587.7
    when age < 30 then 14.818 * p.weight_kg + 486.6
    when age < 60 then 8.126 * p.weight_kg + 845.6
    else 9.082 * p.weight_kg + 658.5 end;
  formula := bmr * (array[1.4, 1.6, 1.8, 2.3])[p.activity];
  tdee := formula;

  select count(*), avg(k) into days, avg_in from (
    select sum(kcal) k from public.logs where user_id = uid and day between today - 28 and today - 1 group by day
  ) d where k > formula * .5;
  select max(day) - min(day), regr_slope(kg, day - today) into span, slope
    from public.weights where user_id = uid and day >= today - 28 having count(*) >= 4;
  if days >= 14 and span >= 14 and slope is not null then
    tdee := least(greatest(avg_in - slope * 7700, formula * .8), formula * 1.2);
    measured := true;
  end if;

  if p.goal <> 'maintain' and p.target_kg is not null then
    wanted := (p.target_kg - p.weight_kg) * 7700 / greatest(coalesce(p.target_date, today + 84) - today, 7);
    if p.goal = 'lose' then
      if p.weight_kg / (m * m) < 18.5 or p.target_kg / (m * m) < 18.5 then
        notes := notes || 'underweight'::text;
      else
        delta := least(greatest(wanted, -.0075 * p.weight_kg * 1100, -.2 * tdee), 0);
      end if;
    else
      delta := greatest(least(wanted, .0035 * p.weight_kg * 1100, .15 * tdee), 0);
    end if;
  end if;

  floor_k := least(greatest(bmr, case when male then 1500 else 1200 end), tdee);
  goal_k := round(greatest(tdee + delta, floor_k) / 10) * 10;
  delta := goal_k - tdee;
  if p.goal <> 'maintain' and p.target_kg is not null and not 'underweight' = any(notes) then
    if abs(p.target_kg - p.weight_kg) < .3 then
      notes := notes || 'reached'::text;
      eta := today;
    elsif abs(delta) >= 20 then
      eta := today + ceil((p.target_kg - p.weight_kg) * 7700 / delta)::int;
      if p.target_date is not null and eta > p.target_date + 3 then notes := notes || 'slower'::text; end if;
    end if;
  end if;

  ref_kg := least(p.weight_kg, 25 * m * m);
  protein := round(ref_kg * case p.goal when 'maintain' then 1.0 else 1.6 end);
  fat := round(goal_k * .27 / 9);
  return jsonb_build_object(
    'maintenance', round(tdee), 'measured', measured, 'bmr', round(bmr), 'eta', eta, 'notes', to_jsonb(notes),
    'bmi', round(p.weight_kg / (m * m), 1),
    'need', jsonb_build_object(
      'kcal', goal_k, 'protein', protein, 'fat', fat, 'carbs', round((goal_k - protein * 4 - fat * 9) / 4), 'fibre', round(goal_k * .015),
      'calcium', 1000, 'iron', case when male then 19 else 29 end, 'magnesium', case when male then 440 else 370 end,
      'zinc', case when male then 17 else 13 end, 'potassium', 3500, 'phosphorus', 1000,
      'vita', case when male then 1000 else 840 end, 'vitc', case when male then 80 else 65 end, 'vitd', 15,
      'b1', case when male then 1.8 else 1.7 end, 'b2', case when male then 2.5 else 2.4 end, 'b3', case when male then 18 else 14 end,
      'b6', case when male then 2.4 else 1.9 end, 'folate', case when male then 300 else 220 end, 'b12', 2.2),
    'limit', jsonb_build_object('sugar', round(goal_k * .1 / 4), 'satfat', round(goal_k * .1 / 9), 'sodium', 2000));
end $$;

create function game.day_sum(uid uuid, d date, k text) returns numeric
language sql stable set search_path = '' as $$
  select coalesce(sum((n->>k)::numeric), 0) from public.logs where user_id = uid and day = d and not late
$$;

create function game.quest_value(uid uuid, d date, metric text) returns numeric
language plpgsql stable set search_path = '' as $$
begin
  return case metric
    when 'meals' then (select count(distinct meal) from public.logs where user_id = uid and day = d and not late)
    when 'new_food' then (select count(distinct food_id) from public.logs l where user_id = uid and day = d and not late and food_id is not null
      and not exists (select 1 from public.logs o where o.user_id = uid and o.food_id = l.food_id and o.day < d))
    when 'fruit' then (select count(*) from public.logs l join public.foods f on f.id = l.food_id where l.user_id = uid and l.day = d and not l.late and f.cat = 'Fruit')
    when 'legume' then (select count(*) from public.logs l join public.foods f on f.id = l.food_id where l.user_id = uid and l.day = d and not l.late and f.cat = 'Dal & legumes')
    when 'variety' then (select count(distinct food_id) from public.logs where user_id = uid and day = d and not late)
    when 'workout' then (select count(*) from public.workouts where user_id = uid and day = d)
    else game.day_sum(uid, d, metric) end;
end $$;

create function game.ensure_quests(uid uuid, d date) returns void
language sql set search_path = '' as $$
  insert into public.user_quests (user_id, day, quest_id)
  select uid, d, id from (
    select id from public.quests where active order by pinned desc, md5(uid::text || d::text || id) limit 3
  ) q
  where not exists (select 1 from public.user_quests where user_id = uid and day = d)
  on conflict do nothing
$$;

create function game.level(xp bigint) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  l int := 1;
  rest numeric := greatest(xp, 0);
  need numeric := 100;
begin
  while rest >= need loop
    rest := rest - need;
    l := l + 1;
    need := round(100 * power(l, 1.5));
  end loop;
  return jsonb_build_object('level', l, 'into', rest, 'need', need, 'total', greatest(xp, 0));
end $$;

create function game.streak(uid uuid) returns int
language plpgsql stable set search_path = '' as $$
declare
  d date := game.today(uid);
  first date;
  n int := 0;
  wk date;
  missed int := 0;
begin
  select min(day) into first from public.logs where user_id = uid and not late;
  if first is null then return 0; end if;
  if not exists (select 1 from public.logs where user_id = uid and day = d and not late) then d := d - 1; end if;
  while d >= first loop
    if wk is distinct from date_trunc('week', d)::date then
      wk := date_trunc('week', d)::date;
      missed := 0;
    end if;
    if exists (select 1 from public.logs where user_id = uid and day = d and not late) then
      n := n + 1;
    else
      missed := missed + 1;
      exit when missed > 2;
    end if;
    d := d - 1;
  end loop;
  return n;
end $$;

create function game.metric(uid uuid, metric text) returns numeric
language plpgsql stable set search_path = '' as $$
begin
  return case metric
    when 'meals' then (select count(*) from public.logs where user_id = uid and not late)
    when 'recipes' then (select count(*) from public.foods where owner = uid and src = 'My recipe')
    when 'logged_days' then (select count(distinct day) from public.logs where user_id = uid and not late)
    when 'protein_days' then (select count(*) from public.xp_events where user_id = uid and kind = 'protein')
    when 'protein_days_week' then (select coalesce(max(c), 0) from (select count(*) c from public.xp_events where user_id = uid and kind = 'protein' group by date_trunc('week', day)) w)
    when 'bosses' then (select count(*) from public.user_bosses where user_id = uid and beaten_at is not null)
    when 'districts' then (select count(*) from public.user_districts where user_id = uid)
    when 'districts_left' then (select count(*) from public.districts) - (select count(*) from public.user_districts where user_id = uid)
    when 'foods' then (select count(distinct food_id) from public.logs where user_id = uid and not late)
    when 'workout_days' then (select count(*) from public.xp_events where user_id = uid and kind = 'workout')
    when 'legendary_left' then (select count(*) from public.awards a where rarity = 'legendary' and not exists (select 1 from public.user_awards u where u.user_id = uid and u.award_id = a.id))
    when 'chai_days' then (select count(distinct l.day) from public.logs l join public.foods f on f.id = l.food_id where l.user_id = uid and not l.late and f.cat = 'Drinks' and (f.name || ' ' || f.alt) ~* '\mchai\M')
    when 'south_trio' then (select count(distinct k) from public.logs l, unnest(array['idli', 'dosa', 'sambar']) k where l.user_id = uid and not l.late and l.name ~* k)
    when 'fruit_kinds' then (select count(distinct l.food_id) from public.logs l join public.foods f on f.id = l.food_id where l.user_id = uid and not l.late and f.cat = 'Fruit')
    when 'iron_days' then (
      with t as materialized (select (game.targets(uid)->'need'->>'iron')::numeric v)
      select count(*) from (select sum((n->>'iron')::numeric) s from public.logs where user_id = uid and not late group by day) d, t where s >= t.v)
    when 'full_days' then (
      with t as materialized (select game.targets(uid)->'need' v),
      sums as (
        select l.day, e.key, sum(e.value::numeric) s from public.logs l, jsonb_each_text(l.n) e
        where l.user_id = uid and not l.late and e.key in ('protein','fibre','calcium','iron','magnesium','zinc','vitc','folate') group by 1, 2)
      select count(*) from (
        select day from sums, t group by day having count(*) filter (where s >= .8 * (t.v->>key)::numeric) = 8) x)
    else null end;
end $$;

create function game.check_awards(uid uuid) returns void
language plpgsql set search_path = '' as $$
declare
  a record;
  ok boolean;
begin
  for a in select * from public.awards w
    where not exists (select 1 from public.user_awards u where u.user_id = uid and u.award_id = w.id)
    order by (rarity = 'mythic'), sort
  loop
    select bool_and(case when r ? 'gte' then game.metric(uid, r->>'metric') >= (r->>'gte')::numeric
                         else game.metric(uid, r->>'metric') <= (r->>'lte')::numeric end)
      into ok from jsonb_array_elements(a.rule) r;
    if ok then
      perform pg_advisory_xact_lock(hashtext('award:' || a.id));
      insert into public.user_awards (user_id, award_id, seq)
      select uid, a.id, coalesce(max(seq), 0) + 1 from public.user_awards where award_id = a.id
      on conflict (user_id, award_id) do nothing;
    end if;
  end loop;
end $$;

create function game.update_boss(uid uuid, d date) returns void
language plpgsql set search_path = '' as $$
declare
  wk date := date_trunc('week', d)::date;
  dmg int;
  b public.user_bosses;
begin
  insert into public.user_bosses (user_id, week, boss_id, hp)
  select uid, wk, id, hp from public.bosses order by sort
  offset (select count(*) from public.user_bosses where user_id = uid and week < wk) % (select count(*) from public.bosses) limit 1
  on conflict do nothing;
  select coalesce(sum(damage), 0) into dmg from public.xp_events where user_id = uid and day between wk and wk + 6;
  update public.user_bosses set damage = greatest(case when beaten_at is not null then hp else 0 end, least(hp, dmg)),
    beaten_at = coalesce(beaten_at, case when dmg >= hp then now() end)
  where user_id = uid and week = wk returning * into b;
  if b.beaten_at is not null then
    insert into public.xp_events (user_id, day, kind, ref, xp, sparks, damage)
    select uid, d, kind, wk::text, xp, sparks, 0 from public.xp_rules where kind = 'boss'
    on conflict (user_id, kind, ref) do nothing;
  end if;
end $$;

create function game.recalc_day(uid uuid, d date) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t jsonb;
  need_k numeric;
  k numeric;
  meals int;
  cap int;
  want text[] := '{}';
begin
  perform pg_advisory_xact_lock(hashtext('user:' || uid::text));
  t := game.targets(uid);
  if t is null then return; end if;
  perform game.ensure_quests(uid, d);

  select count(*), coalesce(sum(kcal), 0) into meals, k from public.logs where user_id = uid and day = d and not late;
  select daily_cap into cap from public.xp_rules where kind = 'meal';
  select coalesce(array_agg('meal|' || d || ':' || i), '{}') into want from generate_series(1, least(meals, cap)) i;
  if meals > 0 and game.day_sum(uid, d, 'protein') >= (t->'need'->>'protein')::numeric then want := want || ('protein|' || d); end if;
  need_k := (t->'need'->>'kcal')::numeric;
  if d < game.today(uid) and k between need_k * .9 and need_k * 1.1 then want := want || ('calories|' || d); end if;
  if exists (select 1 from public.workouts where user_id = uid and day = d) then want := want || ('workout|' || d); end if;

  update public.user_quests uq set
    goal = g.goal, progress = least(g.val, g.goal), done = g.val >= g.goal
  from (
    select q.id, game.quest_value(uid, d, q.metric) val,
      case when q.goal > 0 then q.goal else (t->'need'->>q.metric)::numeric end goal
    from public.quests q join public.user_quests x on x.quest_id = q.id and x.user_id = uid and x.day = d
  ) g where uq.user_id = uid and uq.day = d and uq.quest_id = g.id;
  select want || coalesce(array_agg('quest|' || d || ':' || quest_id), '{}') into want from public.user_quests where user_id = uid and day = d and done;
  if (select count(*) >= 3 and bool_and(done) from public.user_quests where user_id = uid and day = d) then want := want || ('all_quests|' || d); end if;

  delete from public.xp_events where user_id = uid and day = d and kind <> 'boss' and not (kind || '|' || ref) = any(want);
  insert into public.xp_events (user_id, day, kind, ref, xp, sparks, damage)
  select uid, d, r.kind, split_part(w, '|', 2), r.xp, r.sparks, r.damage
  from unnest(want) w join public.xp_rules r on r.kind = split_part(w, '|', 1)
  on conflict (user_id, kind, ref) do nothing;

  perform game.update_boss(uid, d);
  perform game.check_awards(uid);
end $$;

create function game.touch() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := coalesce(new.user_id, old.user_id);
  first_ok date;
  d date;
begin
  if not exists (select 1 from public.profiles where id = uid) then return null; end if;
  first_ok := game.today(uid) - 1;
  for d in select distinct x from unnest(array[case when tg_op <> 'INSERT' then old.day end, case when tg_op <> 'DELETE' then new.day end]) x where x >= first_ok loop
    perform game.recalc_day(uid, d);
  end loop;
  return null;
end $$;
create trigger touch after insert or update or delete on public.logs for each row execute function game.touch();
create trigger touch after insert or update or delete on public.workouts for each row execute function game.touch();

create function game.touch_recipe() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.owner is not null and exists (select 1 from public.profiles where id = new.owner) then perform game.check_awards(new.owner); end if;
  return null;
end $$;
create trigger touch_recipe after insert on public.foods for each row execute function game.touch_recipe();

create function game.sparks(uid uuid) returns bigint
language sql stable set search_path = '' as $$
  select coalesce((select sum(sparks) from public.xp_events where user_id = uid), 0) - coalesce((select sum(cost) from public.user_districts where user_id = uid), 0)
$$;

create function public.settle() returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  today date := game.today(auth.uid());
  d date;
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid) then return; end if;
  for d in
    select distinct l.day from public.logs l
    where l.user_id = uid and not l.late and l.day < today and l.day >= today - 60
      and (l.day = today - 1 or not exists (select 1 from public.settled s where s.user_id = uid and s.day = l.day))
    order by 1
  loop
    perform game.recalc_day(uid, d);
    insert into public.settled values (uid, d) on conflict do nothing;
  end loop;
  perform game.recalc_day(uid, today);
end $$;

create table public.settled (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  primary key (user_id, day)
);

create function public.home(d date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  today date := game.today(auth.uid());
  p public.profiles;
  t jsonb;
begin
  select * into p from public.profiles where id = uid;
  if not found then return null; end if;
  d := coalesce(d, today);
  t := game.targets(uid);
  return jsonb_build_object(
    'today', today, 'day', d, 'profile', to_jsonb(p), 'targets', t,
    'logs', coalesce((select jsonb_agg(to_jsonb(l) - 'user_id' order by l.created_at) from public.logs l where user_id = uid and day = d), '[]'),
    'workouts', coalesce((select jsonb_agg(to_jsonb(w) - 'user_id') from public.workouts w where user_id = uid and day = d), '[]'),
    'level', game.level((select coalesce(sum(xp), 0) from public.xp_events where user_id = uid)),
    'sparks', greatest(game.sparks(uid), 0),
    'streak', game.streak(uid),
    'logged_days', game.metric(uid, 'logged_days'),
    'calorie_xp_yesterday', exists (select 1 from public.xp_events where user_id = uid and day = today - 1 and kind = 'calories'),
    'check_in', coalesce((select sum(kcal) < .7 * (t->'need'->>'kcal')::numeric from public.logs where user_id = uid and day = today - 1), false),
    'quests', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'title', q.title, 'metric', q.metric, 'progress', round(uq.progress, 1), 'goal', uq.goal, 'done', uq.done) order by q.pinned desc, q.id)
      from public.user_quests uq join public.quests q on q.id = uq.quest_id where uq.user_id = uid and uq.day = today), '[]'),
    'boss', (select jsonb_build_object('name', b.name, 'intro', b.intro, 'hp', ub.hp, 'damage', ub.damage, 'beaten', ub.beaten_at is not null)
      from public.user_bosses ub join public.bosses b on b.id = ub.boss_id where ub.user_id = uid and ub.week = date_trunc('week', today)::date),
    'districts', (select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'cost', x.cost, 'chapter', x.chapter,
        'story', case when u.user_id is not null then x.story end, 'restored', u.user_id is not null,
        'unlock_kind', x.unlock_kind, 'unlock_id', x.unlock_id, 'unlock_name', x.unlock_name) order by x.sort)
      from public.districts x left join public.user_districts u on u.district_id = x.id and u.user_id = uid),
    'reveals', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'title', a.title, 'how', a.how, 'rarity', a.rarity, 'seq', u.seq) order by u.earned_at, a.sort)
      from public.user_awards u join public.awards a on a.id = u.award_id where u.user_id = uid and not u.seen), '[]'),
    'has_mythic', exists (select 1 from public.user_awards u join public.awards a on a.id = u.award_id where u.user_id = uid and a.rarity = 'mythic'),
    'mythic_seq', (select min(u.seq) from public.user_awards u join public.awards a on a.id = u.award_id where u.user_id = uid and a.rarity = 'mythic'),
    'rules', (select jsonb_object_agg(kind, jsonb_build_object('label', label, 'xp', xp, 'sparks', sparks, 'cap', daily_cap)) from public.xp_rules));
end $$;

create function public.award_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_agg(jsonb_build_object(
    'id', a.id, 'rarity', a.rarity, 'hidden', a.hidden,
    'title', case when a.hidden and u.user_id is null then '???' else a.title end,
    'how', case when a.hidden and u.user_id is null then a.hint else a.how end,
    'earned', u.user_id is not null, 'seq', u.seq, 'earned_at', u.earned_at,
    'progress', case when not a.hidden and u.user_id is null and jsonb_array_length(a.rule) = 1 and a.rule->0 ? 'gte'
      then jsonb_build_object('now', least(game.metric(auth.uid(), a.rule->0->>'metric'), (a.rule->0->>'gte')::numeric), 'goal', (a.rule->0->>'gte')::numeric) end,
    'owners', round(100.0 * (select count(*) from public.user_awards x where x.award_id = a.id) / greatest((select count(*) from public.profiles), 1), 1)
  ) order by a.sort)
  from public.awards a left join public.user_awards u on u.award_id = a.id and u.user_id = auth.uid()
  where auth.uid() is not null
$$;

create function public.see_awards(ids text[]) returns void
language sql security definer set search_path = '' as $$
  update public.user_awards set seen = true where user_id = auth.uid() and award_id = any(ids)
$$;

create function public.restore_district(district text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  x public.districts;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  perform pg_advisory_xact_lock(hashtext('user:' || uid::text));
  select * into x from public.districts where id = district;
  if not found then raise exception 'Unknown district.'; end if;
  if exists (select 1 from public.user_districts where user_id = uid and district_id = x.id) then return; end if;
  if exists (select 1 from public.districts o where o.sort < x.sort and not exists (select 1 from public.user_districts u where u.user_id = uid and u.district_id = o.id)) then
    raise exception 'Restore the earlier districts first.';
  end if;
  if game.sparks(uid) < x.cost then raise exception 'Not enough Sparks yet.'; end if;
  insert into public.user_districts (user_id, district_id, cost) values (uid, x.id, x.cost);
  perform game.check_awards(uid);
end $$;

create function public.equip(kind text, item text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if not (kind = 'theme' and item = 'alert') and not (kind = 'gear' and item is null) and not exists (
    select 1 from public.districts d join public.user_districts u on u.district_id = d.id and u.user_id = uid
    where d.unlock_kind = equip.kind and d.unlock_id = item) then raise exception 'You have not unlocked that yet.'; end if;
  if kind = 'theme' then update public.profiles set theme = item where id = uid;
  elsif kind = 'gear' then update public.profiles set gear = item where id = uid;
  end if;
end $$;

create function public.save_recipe(title text, items jsonb, cooked_g numeric, servings numeric) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  raw_g numeric;
  total numeric;
  nut jsonb;
  d smallint;
  new_id text;
  cnt int;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) not between 1 and 40 then raise exception 'Add at least one ingredient.'; end if;
  if servings is null or servings <= 0 or servings > 100 then raise exception 'Check the number of servings.'; end if;
  select sum((i->>'grams')::numeric), max(f.diet), count(*) into raw_g, d, cnt
    from jsonb_array_elements(items) i join public.foods f on f.id = i->>'food_id' and (f.owner is null or f.owner = uid)
    where (i->>'grams')::numeric > 0;
  if cnt <> jsonb_array_length(items) then raise exception 'Check the ingredients.'; end if;
  total := coalesce(cooked_g, raw_g);
  if total <= 0 or total < raw_g * .2 then raise exception 'The cooked weight looks too low.'; end if;
  select jsonb_object_agg(key, v) into nut from (
    select e.key, round(sum(e.value::numeric * (i->>'grams')::numeric / 100) * 100 / total, 4) v
    from jsonb_array_elements(items) i join public.foods f on f.id = i->>'food_id', jsonb_each_text(f.n) e
    group by e.key having count(*) = cnt or e.key not in ('b12', 'vitd')
  ) s;
  insert into public.foods (owner, name, cat, unit, unit_g, diet, src, n)
  values (uid, title, 'My recipes', 'serving', round(total / servings, 1), d, 'My recipe', nut) returning id into new_id;
  return new_id;
end $$;

create function public.history(days int default 30) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'days', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'kcal', round(k), 'protein', round(p)) order by day)
      from (select day, sum(kcal) k, sum(protein) p from public.logs where user_id = auth.uid() and day > game.today(auth.uid()) - least(days, 366) group by day) x), '[]'),
    'average', coalesce((select jsonb_object_agg(key, round(s / c, 2)) from (
      select e.key, sum(e.value::numeric) s, (select count(distinct day) from public.logs where user_id = auth.uid() and day between game.today(auth.uid()) - 7 and game.today(auth.uid()) - 1) c
      from public.logs l, jsonb_each_text(l.n) e where l.user_id = auth.uid() and l.day between game.today(auth.uid()) - 7 and game.today(auth.uid()) - 1 group by e.key) y where c > 0), '{}'),
    'weights', coalesce((select jsonb_agg(jsonb_build_object('day', day, 'kg', kg) order by day) from public.weights where user_id = auth.uid() and day > game.today(auth.uid()) - least(days, 366)), '[]'))
$$;

create function public.recent_foods() returns table (food_id text, grams numeric)
language sql stable security definer set search_path = '' as $$
  select food_id, grams from (
    select distinct on (l.food_id) l.food_id, l.grams, l.created_at from public.logs l
    where l.user_id = auth.uid() and l.food_id is not null order by l.food_id, l.created_at desc
  ) x order by created_at desc limit 200
$$;

create function public.add_friend(friend_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  other uuid;
begin
  select id into other from public.profiles where code = upper(trim(friend_code));
  if other is null or uid is null then raise exception 'No player has that code.'; end if;
  if other = uid then raise exception 'That is your own code.'; end if;
  if exists (select 1 from public.friends where from_id = other and to_id = uid) then
    update public.friends set accepted = true where from_id = other and to_id = uid;
    return 'accepted';
  end if;
  insert into public.friends (from_id, to_id) values (uid, other) on conflict do nothing;
  return 'sent';
end $$;

create function public.answer_friend(other uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if accept then
    update public.friends set accepted = true where from_id = other and to_id = auth.uid();
  else
    delete from public.friends where (from_id = other and to_id = auth.uid()) or (from_id = auth.uid() and to_id = other);
  end if;
end $$;

create function public.friend_board() returns jsonb
language sql stable security definer set search_path = '' as $$
  with f as (
    select case when from_id = auth.uid() then to_id else from_id end id, accepted, from_id
    from public.friends where auth.uid() in (from_id, to_id)
  )
  select jsonb_build_object(
    'requests', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name)) from f join public.profiles p using (id) where not f.accepted and f.from_id <> auth.uid()), '[]'),
    'friends', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name)) from f join public.profiles p using (id) where f.accepted), '[]'),
    'board', case when (select board_on from public.profiles where id = auth.uid()) then coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'quests', q, 'me', id = auth.uid()) order by q desc, name) from (
        select p.id, p.name, (select count(*) from public.user_quests uq where uq.user_id = p.id and uq.done and uq.day >= date_trunc('week', game.today(p.id))::date) q
        from public.profiles p where p.board_on and (p.id = auth.uid() or p.id in (select id from f where accepted))) b), '[]') end)
$$;

create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid()
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','foods','logs','weights','workouts','xp_rules','quests','user_quests','xp_events','awards','user_awards','districts','user_districts','bosses','user_bosses','friends','scans','settled'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

grant select on public.profiles to authenticated;
grant insert (id, name, sex, birth, height_cm, weight_kg, activity, goal, target_kg, target_date, diet, tz) on public.profiles to authenticated;
grant update (name, sex, birth, height_cm, activity, goal, target_kg, target_date, diet, tz, game_on, sound_on, board_on) on public.profiles to authenticated;
create policy own on public.profiles to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, insert, delete on public.foods to authenticated;
create policy read on public.foods for select to authenticated using (owner is null or owner = (select auth.uid()));
create policy make on public.foods for insert to authenticated with check (owner = (select auth.uid()) and src in ('My food', 'Label', 'Photo estimate'));
create policy remove on public.foods for delete to authenticated using (owner = (select auth.uid()));

grant select, delete on public.logs, public.weights, public.workouts to authenticated;
grant insert (day, meal, food_id, grams), update (day, meal, grams) on public.logs to authenticated;
grant insert (user_id, day, kg), update (kg, day, user_id) on public.weights to authenticated;
grant insert (day, kind, minutes) on public.workouts to authenticated;
create policy own on public.logs to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.weights to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.workouts to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke execute on all functions in schema public, game from public, anon;
grant execute on function public.settle(), public.home(date), public.award_list(), public.see_awards(text[]), public.restore_district(text), public.equip(text, text),
  public.save_recipe(text, jsonb, numeric, numeric), public.history(int), public.recent_foods(), public.add_friend(text), public.answer_friend(uuid, boolean),
  public.friend_board(), public.delete_account() to authenticated;
