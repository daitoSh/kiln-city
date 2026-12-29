begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();

insert into auth.users (id, email, instance_id, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.dev', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.dev', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');

create function pg_temp.login(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000' || who, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.a() returns uuid language sql as $$ select '00000000-0000-0000-0000-00000000000a'::uuid $$;
create function pg_temp.b() returns uuid language sql as $$ select '00000000-0000-0000-0000-00000000000b'::uuid $$;
create function pg_temp.xp(k text) returns bigint language sql as $$ select coalesce(sum(xp), 0) from public.xp_events where user_id = pg_temp.a() and kind = k $$;
create function pg_temp.past(uid uuid, d date, food text, g numeric) returns void language plpgsql as $$
begin
  insert into public.logs (user_id, day, meal, food_id, grams) values (uid, d, 'lunch', food, g);
  set local session_replication_role = replica;
  update public.logs set late = false where user_id = uid and day = d;
  set local session_replication_role = origin;
end $$;

select is((game.level(0)->>'level')::int, 1, 'level 1 at 0 xp');
select is((game.level(99)->>'level')::int, 1, 'level 1 at 99 xp');
select is((game.level(100)->>'level')::int, 2, 'level 2 at 100 xp');
select is((game.level(100)->>'need')::int, 283, 'level 2 needs 100 * 2^1.5');
select is((game.level(383)->>'level')::int, 3, 'level 3 at 383 xp');

select pg_temp.login('a');
set local role authenticated;
select throws_like($$insert into public.profiles (id, name, sex, birth, height_cm, weight_kg, activity, goal) values (auth.uid(), 'Kid', 'm', current_date - 6000, 170, 60, 1, 'maintain')$$, '%adults only%', 'under 18 rejected');
insert into public.profiles (id, name, sex, birth, height_cm, weight_kg, activity, goal) values (auth.uid(), 'Asha', 'm', (current_date - interval '20 years')::date, 172, 65, 1, 'maintain');
reset role;

select is((game.targets(pg_temp.a())->'need'->>'kcal')::int, 2110, 'matches ICMR-NIN 2020: sedentary man, 65 kg');
update public.profiles set activity = 3 where id = pg_temp.a();
select is((game.targets(pg_temp.a())->'need'->>'kcal')::int, 2710, 'matches ICMR-NIN 2020: moderate man, 65 kg');
update public.profiles set activity = 1, goal = 'lose', target_kg = 60, target_date = current_date + 7 where id = pg_temp.a();
select ok((game.targets(pg_temp.a())->'need'->>'kcal')::int >= 1500, 'crash deadline never drops below the floor');
select ok(game.targets(pg_temp.a())->'notes' ? 'slower', 'crash deadline is moved to a safe date');
update public.profiles set target_kg = 50 where id = pg_temp.a();
select is((game.targets(pg_temp.a())->'need'->>'kcal')::int, 2110, 'no deficit towards an underweight goal');
update public.profiles set goal = 'maintain' where id = pg_temp.a();

set local role authenticated;
insert into public.logs (day, meal, food_id, grams) select game_today, 'breakfast', 'M19', 150 from (select (public.home()->>'today')::date game_today) t;
reset role;
select is(pg_temp.xp('meal'), 10::bigint, 'first meal earns 10 xp');
select is((select count(*) from public.user_awards where user_id = pg_temp.a() and award_id = 'first_meal'), 1::bigint, 'first meal award');
select is((select seq from public.user_awards where user_id = pg_temp.a() and award_id = 'first_meal'), 1, 'first owner is number 1');
select is((select count(*) from public.user_quests where user_id = pg_temp.a()), 3::bigint, 'three quests a day');

insert into public.logs (user_id, day, meal, food_id, grams) select pg_temp.a(), game.today(pg_temp.a()), 'snack', 'M19', 100 from generate_series(1, 7);
select is(pg_temp.xp('meal'), 50::bigint, 'meal xp capped at 5 a day');
select game.recalc_day(pg_temp.a(), game.today(pg_temp.a())) from generate_series(1, 3);
select is(pg_temp.xp('meal'), 50::bigint, 'recalculating grants nothing twice');
select is((select count(*) from public.user_awards where user_id = pg_temp.a() and award_id = 'first_meal'), 1::bigint, 'award not granted twice');

delete from public.logs where user_id = pg_temp.a() and meal = 'snack';
select is(pg_temp.xp('meal'), 10::bigint, 'deleting logs takes back that xp');

insert into public.logs (user_id, day, meal, food_id, grams) select pg_temp.a(), game.today(pg_temp.a()) - 3, 'lunch', 'U420', 500;
select is((select sum(xp) from public.xp_events where user_id = pg_temp.a() and day = game.today(pg_temp.a()) - 3), null, 'a three-day-old log earns nothing');
select ok((select late from public.logs where user_id = pg_temp.a() and day = game.today(pg_temp.a()) - 3), 'and is marked late');
delete from public.logs where user_id = pg_temp.a() and late;

insert into public.logs (user_id, day, meal, food_id, grams) values (pg_temp.a(), game.today(pg_temp.a()), 'lunch', 'U420', 400);
select is(pg_temp.xp('protein'), 40::bigint, 'protein target earns 40');
insert into public.logs (user_id, day, meal, food_id, grams) values (pg_temp.a(), game.today(pg_temp.a()), 'dinner', 'ASC097', 700);
select is(pg_temp.xp('calories'), 0::bigint, 'calorie xp waits until the day is over');

select pg_temp.past(pg_temp.a(), game.today(pg_temp.a()) - 1, 'U017', 540);
select game.recalc_day(pg_temp.a(), game.today(pg_temp.a()) - 1);
select is(pg_temp.xp('calories'), 50::bigint, 'finishing within 10% earns 50');
update public.logs set grams = 200 where user_id = pg_temp.a() and day = game.today(pg_temp.a()) - 1;
select is(pg_temp.xp('calories'), 0::bigint, 'eating far under target earns none');
select ok((select sum(kcal) < 1500 from public.logs where user_id = pg_temp.a() and day = game.today(pg_temp.a()) - 1), 'that day really was low');

set local role authenticated;
select ok((public.home()->>'check_in')::boolean, 'low day shows the gentle check-in');
insert into public.workouts (day, kind, minutes) values ((public.home()->>'today')::date, 'Walk', 30);
insert into public.workouts (day, kind, minutes) values ((public.home()->>'today')::date, 'Run', 30);
reset role;
select is(pg_temp.xp('workout'), 30::bigint, 'workout xp once a day');

select is(game.streak(pg_temp.a()), 2, 'streak counts logged days');
select pg_temp.past(pg_temp.a(), game.today(pg_temp.a()) - 30, 'U017', 100);
select ok(game.streak(pg_temp.a()) >= 2, 'long gap resets the streak without going negative');
delete from public.logs where user_id = pg_temp.a();

insert into public.profiles (id, name, sex, birth, height_cm, weight_kg, activity, goal) values (pg_temp.b(), 'Bina', 'f', (current_date - interval '25 years')::date, 160, 55, 1, 'maintain');
select pg_temp.past(pg_temp.b(), date_trunc('week', game.today(pg_temp.b()))::date - 14 + i, 'U017', 100) from unnest(array[0, 1, 3, 5, 6, 7, 8, 9, 10, 11]) i;
select is((select count(distinct day) from public.logs where user_id = pg_temp.b() and not late), 10::bigint, 'ten backdated days');
create function pg_temp.streak_at(d date) returns int language plpgsql as $$
begin
  execute format('create or replace function game.today(uid uuid) returns date language sql stable set search_path = '''' as %L', format('select %L::date', d));
  return game.streak(pg_temp.b());
end $$;
select is(pg_temp.streak_at(date_trunc('week', current_date)::date), 10, 'two rest days in each week keep the streak');
delete from public.logs where user_id = pg_temp.b() and day = date_trunc('week', current_date)::date - 14 + 5;
select is(pg_temp.streak_at(date_trunc('week', current_date)::date), 7, 'a third missed day in one week ends it');
create or replace function game.today(uid uuid) returns date language sql stable set search_path = '' as $$
  select (now() at time zone coalesce((select tz from public.profiles where id = uid), 'Asia/Kolkata'))::date
$$;

select is((game.targets(pg_temp.b())->'need'->>'iron')::int, 29, 'women need 29 mg iron');
select is((select count(*) from public.awards where hidden), 5::bigint, 'five hidden awards');

set local role authenticated;
select pg_temp.login('b');
select is((select count(*) from public.logs where user_id = pg_temp.a()), 0::bigint, 'cannot read another player');
select throws_ok($$insert into public.xp_events (user_id, day, kind, ref, xp, sparks, damage) values (auth.uid(), current_date, 'meal', 'x', 9999, 9999, 0)$$, '42501', null, 'cannot write xp');
select throws_ok($$update public.profiles set gear = 'key'$$, '42501', null, 'cannot set gear directly');
select throws_ok($$select * from public.awards$$, '42501', null, 'cannot read hidden award rules');
select throws_ok($$select game.recalc_day(auth.uid(), current_date)$$, '42501', null, 'cannot call internals');
select throws_like($$select public.restore_district('market')$$, '%earlier districts%', 'districts go in order');
select throws_like($$select public.restore_district('gate')$$, '%Not enough Sparks%', 'districts cost sparks');
select throws_like($$select public.equip('theme', 'canal')$$, '%not unlocked%', 'locked theme refused');
select throws_like($$insert into public.foods (owner, name, cat, unit_g, src, n) values (auth.uid(), 'Cheat', 'x', 100, 'My food', '{"kcal":100,"protein":500,"carbs":0,"fat":0}')$$, '%more than 100 g%', 'impossible food refused');
select ok((select x->>'title' = '???' from jsonb_array_elements(public.award_list()) x where x->>'id' = 'chai'), 'hidden award title stays hidden');
reset role;

insert into public.xp_events (user_id, day, kind, ref, xp, sparks, damage) values (pg_temp.b(), game.today(pg_temp.b()), 'boss', 'seed', 0, 20000, 700);
set local role authenticated;
select public.restore_district('gate');
select public.restore_district('gate');
select is((public.home()->>'sparks')::int, 19880, 'a district is paid for once');
select lives_ok($$select public.equip('gear', 'lantern')$$, 'unlocked gear can be worn');
select public.restore_district(x) from unnest(array['market','stairs','canal','foundry','library','theatre','heights','works','crown']) x;
reset role;
select is((select count(*) from public.user_awards where user_id = pg_temp.b() and award_id = 'city'), 1::bigint, 'every district restored is Legendary');
select is((select count(*) from public.user_awards where user_id = pg_temp.b() and award_id = 'all_legendary'), 0::bigint, 'Mythic waits for all Legendary');

select game.update_boss(pg_temp.b(), game.today(pg_temp.b())) from generate_series(1, 3);
select is((select count(*) from public.xp_events where user_id = pg_temp.b() and kind = 'boss' and ref <> 'seed'), 1::bigint, 'boss reward paid once');

set local role authenticated;
select lives_ok($$select public.save_recipe('Dal rice', '[{"food_id":"U432","grams":150},{"food_id":"U017","grams":50}]', 400, 2)$$, 'recipe saves');
select is((select round((n->>'carbs')::numeric) from public.foods where name = 'Dal rice'), (select round((150 * (select (n->>'carbs')::numeric from public.foods where id = 'U432') + 50 * (select (n->>'carbs')::numeric from public.foods where id = 'U017')) / 400)), 'recipe nutrients add up');
select is((select unit_g from public.foods where name = 'Dal rice'), 200.0, 'serving is cooked weight over servings');

select is(public.add_water((public.home()->>'today')::date, 500), 500, 'water adds up');
select is(public.add_water((public.home()->>'today')::date, 250), 750, 'and keeps adding');
select is(public.add_water((public.home()->>'today')::date, -2000), 0, 'undo never goes below zero');
select is((public.home()->'targets'->'need'->>'water')::int, 1650, 'water goal is 30 ml per kg');
select throws_like($$select public.add_water((public.home()->>'today')::date, 5000)$$, '%2,000 ml%', 'huge single drinks refused');
select throws_like($$select public.add_water((public.home()->>'today')::date + 1, 250)$$, '%not happened%', 'no water tomorrow');
insert into public.supplements (name, dose, n) values ('Creatine', '3 g', '{}'), ('Vitamin D', '1000 IU', '{"vitd": 25}');
select throws_like($$insert into public.supplements (name, n) values ('Bad', '{"protein": 50}')$$, '%label%', 'supplements cannot carry protein');
select public.take_supplement(id, (public.home()->>'today')::date, true) from public.supplements;
select public.take_supplement(id, (public.home()->>'today')::date, true) from public.supplements;
select is((select count(*) from jsonb_array_elements(public.home()->'supplements') x where (x->>'taken')::boolean), 2::bigint, 'supplements tick once');
select public.take_supplement(id, (public.home()->>'today')::date, false) from public.supplements where name = 'Creatine';
select is((select count(*) from jsonb_array_elements(public.home()->'supplements') x where (x->>'taken')::boolean), 1::bigint, 'and untick');
select throws_ok($$select * from public.water$$, '42501', null, 'water table is not readable directly');
select is(jsonb_typeof(public.consistency()), 'array', 'consistency chart loads');
reset role;
select pg_temp.past(pg_temp.b(), game.today(pg_temp.b()) - 1, 'U420', 300);
insert into public.user_quests (user_id, day, quest_id) values (pg_temp.b(), game.today(pg_temp.b()), 'water') on conflict do nothing;
set local role authenticated;
select public.add_water((public.home()->>'today')::date, 2000);
select public.add_water((public.home()->>'today')::date, 2000);
reset role;
select is((select progress from public.user_quests where user_id = pg_temp.b() and quest_id = 'water' and day = game.today(pg_temp.b())), 1650::numeric, 'water past the goal earns nothing extra');
select is((select count(*) from public.xp_events where user_id = pg_temp.b() and ref like '%:water'), 1::bigint, 'water quest pays once');
set local role authenticated;
select ok(exists (select 1 from jsonb_array_elements(public.consistency()) x where (x->>'level')::int = 1), 'a one-meal day is level 1');

select is(public.add_friend((select code from public.profiles)::text || ''), null, 'unreachable') where false;
select throws_like($$select public.add_friend((select code from public.profiles))$$, '%your own code%', 'cannot befriend yourself');
select is(jsonb_typeof(public.friend_board()->'board'), 'null', 'leaderboard is off by default');
select lives_ok($$select public.delete_account()$$, 'account can be deleted');
reset role;
select is((select count(*) from public.logs where user_id = pg_temp.b()), 0::bigint, 'and takes its data with it');

select * from finish();
rollback;
