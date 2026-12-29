insert into public.xp_rules (kind, label, xp, sparks, daily_cap, damage) values
  ('meal', 'Meal logged', 10, 5, 5, 10),
  ('protein', 'Protein target hit', 40, 20, 1, 40),
  ('calories', 'Finished near your calorie target', 50, 25, 1, 50),
  ('workout', 'Workout logged', 30, 15, 1, 30),
  ('quest', 'Quest done', 0, 10, 3, 10),
  ('all_quests', 'All quests done', 50, 25, 1, 50),
  ('boss', 'Boss beaten', 0, 100, 1, 0);

insert into public.quests (id, title, metric, goal, pinned) values
  ('meals', 'Log three meals', 'meals', 3, true),
  ('protein', 'Hit your protein', 'protein', 0, false),
  ('new_food', 'Try a new food', 'new_food', 1, false),
  ('fibre', 'Hit your fibre', 'fibre', 0, false),
  ('fruit', 'Eat a fruit', 'fruit', 1, false),
  ('legume', 'Have dal or legumes', 'legume', 1, false),
  ('variety', 'Eat 6 different foods', 'variety', 6, false),
  ('calcium', 'Get 600 mg of calcium', 'calcium', 600, false),
  ('vitc', 'Hit your vitamin C', 'vitc', 0, false),
  ('workout', 'Log a workout', 'workout', 1, false);

insert into public.bosses (id, sort, name, intro, hp) values
  ('long_night', 1, 'The Long Night', 'It put out the kilns one by one. Every steady day pushes it back.', 600),
  ('rust_choir', 2, 'The Rust Choir', 'A hum in the old pipes that wants everything to stop moving.', 650),
  ('ash_warden', 3, 'The Ash Warden', 'It locks doors nobody asked it to lock. Keep opening them.', 700),
  ('hollow_clock', 4, 'The Hollow Clock', 'It tells you there is no time to cook. It is always wrong.', 700),
  ('fog_broker', 5, 'The Fog Broker', 'It trades in half-remembered days. Write yours down.', 750),
  ('static_king', 6, 'The Static King', 'Loud, bright and empty. Quiet routine drowns it out.', 750);

insert into public.districts (id, sort, name, cost, chapter, story, unlock_kind, unlock_id, unlock_name) values
  ('gate', 1, 'Potter''s Gate', 120, 'One lit window', 'You find the first kiln still warm. Someone banked the coals before they left, the way you would for a person coming home late. You feed it. Across the street, one window answers.', 'gear', 'lantern', 'Gatekeeper''s lantern'),
  ('market', 2, 'Tin Market', 300, 'The scales still work', 'The stalls are bare, but the brass scales swing true. An old woman named Ruvi has been weighing rainwater to keep them honest. "Good," she says, when she sees you write the number down. "Somebody who counts."', 'theme', 'brass', 'Brass hour'),
  ('stairs', 3, 'Hundred Stairs', 550, 'Slow is a speed', 'The lift cables were cut years ago. You climb with the lamp oil, rest on the landings and climb again. By the third week nobody notices the stairs. They only notice the light at the top.', 'gear', 'boots', 'Stair-runner''s boots'),
  ('canal', 4, 'Canal Rows', 850, 'What the water kept', 'When the pumps start, the canal gives back what it swallowed: bicycles, a school bell, eleven brass kettles. Ruvi claims a kettle. The children claim the bell and will not stop ringing it.', 'theme', 'canal', 'Canal blue'),
  ('foundry', 5, 'Foundry Row', 1150, 'The Warden''s ledger', 'Behind the foundry safe is a ledger of every lamp in the city, and beside each one a date. They did not fail. They were switched off, one street at a time, by someone with very neat handwriting.', 'gear', 'gloves', 'Founder''s gloves'),
  ('library', 6, 'Paper Hall', 1500, 'A name in the margin', 'The neat handwriting belongs to Ismet Vor, who ran the grid. In the margin of the last page he wrote: "Not enough for everyone. Better dark than unfair." You read it twice. Then you light the reading room.', 'theme', 'paper', 'Paper white'),
  ('theatre', 7, 'The Orpheon', 1900, 'Full house', 'Three hundred people turn up to sit in a cold theatre because the sign outside works again. There is no play. Someone starts to sing. You keep the lamps steady, which turns out to be the whole job.', 'gear', 'mask', 'Orpheon mask'),
  ('heights', 8, 'Signal Heights', 2300, 'Vor answers', 'From the mast you send a single line to every dead receiver: WE HAVE ENOUGH. Near dawn one replies, in neat, slow code. HOW. You send him the ledger, with every street you have relit.', 'theme', 'signal', 'Signal violet'),
  ('works', 9, 'The Old Works', 2800, 'Two at the kiln', 'Vor comes in person, smaller than his handwriting. He knows which valves stick. The two of you work without talking until the great kiln draws its first breath in nine years.', 'gear', 'key', 'Grid keeper''s key'),
  ('crown', 10, 'Kiln Crown', 3500, 'Morning', 'The last district lights on an ordinary day. No one makes a speech. Ruvi puts the kettle on. From the Crown you can see every window you lit, and in most of them, somebody is having breakfast.', 'theme', 'morning', 'Morning');

insert into public.awards (id, sort, rarity, title, how, hint, hidden, rule) values
  ('first_meal', 1, 'common', 'First light', 'Log your first meal', null, false, '[{"metric":"meals","gte":1}]'),
  ('first_recipe', 2, 'common', 'House recipe', 'Save your first recipe', null, false, '[{"metric":"recipes","gte":1}]'),
  ('days_7', 3, 'rare', 'Seven lamps', 'Log food on 7 days', null, false, '[{"metric":"logged_days","gte":7}]'),
  ('protein_5', 4, 'rare', 'Strong week', 'Hit your protein on 5 days in one week', null, false, '[{"metric":"protein_days_week","gte":5}]'),
  ('days_30', 5, 'epic', 'Night shift', 'Log food on 30 days', null, false, '[{"metric":"logged_days","gte":30}]'),
  ('bosses_10', 6, 'epic', 'Ten nights down', 'Beat 10 weekly bosses', null, false, '[{"metric":"bosses","gte":10}]'),
  ('protein_100', 7, 'legendary', 'Load-bearing', 'Hit your protein on 100 days', null, false, '[{"metric":"protein_days","gte":100}]'),
  ('city', 8, 'legendary', 'Every window', 'Restore every district', null, false, '[{"metric":"districts_left","lte":0}]'),
  ('days_365', 9, 'mythic', 'The long burn', 'Log food on 365 days in total', null, false, '[{"metric":"logged_days","gte":365}]'),
  ('all_legendary', 10, 'mythic', 'Keeper of the Kiln', 'Earn every Legendary award', null, false, '[{"metric":"legendary_left","lte":0}]'),
  ('chai', 11, 'rare', 'Kettle''s on', 'Log chai on 10 different days', 'Ruvi approves of anyone who does this ten times.', true, '[{"metric":"chai_days","gte":10}]'),
  ('south', 12, 'rare', 'Three from the south', 'Log idli, dosa and sambar', 'One is steamed, one is spread, one is poured.', true, '[{"metric":"south_trio","gte":3}]'),
  ('fruit', 13, 'epic', 'Orchard map', 'Log 8 different fruits', 'The orchards had eight gates. Find them all.', true, '[{"metric":"fruit_kinds","gte":8}]'),
  ('iron', 14, 'epic', 'Iron in the walls', 'Meet your iron need on 7 days', 'The Foundry needs seven good pours.', true, '[{"metric":"iron_days","gte":7}]'),
  ('full', 15, 'legendary', 'Nothing missing', 'Reach 80% of eight key nutrients in one day', 'One day, leave no gap in the ledger.', true, '[{"metric":"full_days","gte":1}]');
