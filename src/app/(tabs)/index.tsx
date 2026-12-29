import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gear } from '@/components/badge';
import { MythicFrame } from '@/components/rewards';
import { Skyline } from '@/components/skyline';
import { Bar, Button, Icon, join, Row, T } from '@/components/ui';
import { fmt, INFO, lowIn, type Key } from '@/lib/nutrients';
import { mealNow, MEALS, useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

export default function City() {
  const { home, pal, act, game, sum, partial, reload, day, setDay } = useStore();
  const ins = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [hideCheck, setHideCheck] = useState(false);
  if (!home) return null;
  const { targets, quests, boss, level, sparks, streak, districts, profile } = home;
  const need = targets.need;
  const eaten = Math.round(sum.kcal ?? 0);
  const left = Math.round((need.kcal ?? 0) - eaten);
  const low = lowIn(sum, need).filter((k) => !partial.has(k)).slice(0, 3);
  const restored = districts.filter((d) => d.restored).length;
  const nextUp = districts.find((d) => !d.restored);
  const spark = quests.length ? quests.filter((q) => q.done).length / quests.length : 0;
  const refresh = async () => { setBusy(true); await reload(); setBusy(false); };
  const mealsDone = new Set(home.logs.map((l) => l.meal)).size;

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={refresh} tintColor={pal.on} />}>
      <View style={{ backgroundColor: pal.sky, height: (day ? 400 : 368) + ins.top, justifyContent: 'space-between' }}>
        <View style={{ paddingTop: ins.top + 14, paddingHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            {game ? <>
              <MythicFrame on={home.has_mythic} color={pal.on}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{profile.gear && <Gear id={profile.gear} color={pal.on} />}<T v="bold" color={pal.on}>{home.mythic_seq ? `Level ${level.level}  #${home.mythic_seq}` : `Level ${level.level}`}</T></View></MythicFrame>
              <T v="bold" color={pal.on}>{sparks.toLocaleString('en-IN')} Sparks</T>
            </> : <T v="bold" color={pal.on}>Hello {profile.name}</T>}
          </View>
          {game && <Bar value={level.into / level.need} height={4} color={pal.on} track={pal.far} label={`Level progress, ${level.into} of ${level.need} XP`} />}
          {day ? <T v="mid" color={pal.on} style={{ marginTop: 14 }} onPress={() => setDay(home.today)}>Showing an earlier day. Tap for today.</T> : null}
          <T v="big" color={pal.on} adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ marginTop: day ? 0 : 4 }}>
            {game ? Math.abs(left).toLocaleString('en-IN') : `${mealsDone} of 4`}
          </T>
          <T v="bold" color={pal.on} style={{ marginTop: -2 }}>{game ? `kcal ${left < 0 ? 'over' : 'left of'} ${fmt(need.kcal)}` : 'meals logged today'}</T>
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}><Skyline restored={game ? restored : 10} spark={spark} pal={pal} height={170} /></View>
      </View>

      <View style={{ padding: 20, gap: 20 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Snap a meal" icon="camera" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/snap', params: { meal: mealNow() } })} />
          <Button kind="line" icon="search" label="Search food" style={{ width: 58, paddingHorizontal: 0 }} onPress={() => router.push({ pathname: '/add', params: { meal: mealNow() } })} />
        </View>

        {home.check_in && !hideCheck && !day && (
          <View style={{ backgroundColor: C.raised, borderRadius: 6, padding: 16, gap: 10 }}>
            <T v="bold">How are you doing?</T>
            <T color={C.soft}>Yesterday’s log came out well below what your body needs. If you missed logging something, add it now. If you ate little, a normal, full day today is the best next step.</T>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button kind="line" title="Add to yesterday" style={{ flex: 1, minHeight: 48 }} onPress={() => { const [y, m, d] = home.today.split('-').map(Number); setDay(new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10)); router.push('/food'); }} />
              <Button kind="quiet" title="Okay" onPress={() => setHideCheck(true)} />
            </View>
          </View>
        )}

        {home.logs.length === 0
          ? <T color={C.soft}>Nothing logged yet. Add your {MEALS.find((m) => m.id === mealNow())!.label.toLowerCase().replace(/s$/, '')} and the city wakes up.</T>
          : <Row onPress={() => router.push('/nutrients')} style={{ borderTopWidth: 0, paddingVertical: 0, minHeight: 44 }}>
              <T style={{ flex: 1 }}>{low.length ? <><T v="bold">Running low: </T>{join(low)}</> : <><T v="bold">Well balanced </T>so far today</>}</T><Icon name="next" color={C.soft} />
            </Row>}

        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: C.line, paddingVertical: 10 }}>
            <Row label="Water" onPress={() => router.push('/water')} style={{ flex: 1, borderTopWidth: 0, minHeight: 48, paddingVertical: 0 }}>
              <Icon name="water" color={pal.accent} />
              <View style={{ flex: 1, gap: 6 }}><T v="mid">{fmt(home.water)} of {fmt(need.water)} ml</T><Bar value={home.water / (need.water || 1)} height={6} label="Water" /></View>
            </Row>
            {[250, 500].map((ml) => <Button key={ml} kind="line" title={`+${ml}`} label={`Add ${ml} ml of water`} style={{ minHeight: 48, paddingHorizontal: 12 }} onPress={() => act(() => supabase.rpc('add_water', { d: home.day, amount: ml }), { quiet: true })} />)}
          </View>
          <Row onPress={() => router.push('/supplements')}>
            <Icon name="pill" color={pal.accent} /><T v="mid" style={{ flex: 1 }}>Supplements</T>
            <T color={C.soft}>{home.supplements.length ? `${home.supplements.filter((s) => s.taken).length} of ${home.supplements.length} taken` : 'Add yours'}</T><Icon name="next" color={C.soft} />
          </Row>
        </View>

        {game && <>
          <View>
            <T v="title" style={{ fontSize: 24, lineHeight: 34 }}>Today’s jobs</T>
            {quests.map((q) => (
              <Row key={q.id}>
                <T v="mid" style={{ flex: 1 }}>{q.title}</T>
                {q.done ? <><T v="mid" color={pal.accent}>Done</T><Icon name="check" size={18} color={pal.accent} /></>
                  : <T color={C.soft}>{fmt(q.progress)} of {fmt(q.goal)}{q.metric in INFO ? ` ${INFO[q.metric as Key].unit}` : q.metric === 'water' ? ' ml' : ''}</T>}
              </Row>
            ))}
          </View>
          {boss && (
            <View style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 14, gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T v="bold">{boss.beaten ? `${boss.name} is beaten` : `Boss: ${boss.name}`}</T><T v="mid">{boss.hp - boss.damage} / {boss.hp}</T>
              </View>
              <Bar value={(boss.hp - boss.damage) / boss.hp} height={12} label={`${boss.name} health`} />
              <T v="small" color={C.soft}>{boss.beaten ? 'A new one arrives on Monday.' : boss.intro}</T>
            </View>
          )}
          <View>
            <Row onPress={() => router.push('/districts')}>
              <View style={{ flex: 1 }}><T v="mid">{nextUp ? `Next: ${nextUp.name}` : 'Every district is lit'}</T><T v="small" color={C.soft}>{nextUp ? (sparks >= nextUp.cost ? 'You have enough Sparks to restore it' : `${sparks} of ${nextUp.cost} Sparks`) : 'Read the whole story again'}</T></View><Icon name="next" color={C.soft} />
            </Row>
            <Row onPress={() => router.push('/awards')}>
              <View style={{ flex: 1 }}><T v="mid">Awards</T><T v="small" color={C.soft}>{home.logged_days} {home.logged_days === 1 ? 'day' : 'days'} logged{streak > 1 ? `, ${streak} in this run` : ''}</T></View><Icon name="next" color={C.soft} />
            </Row>
            <Row onPress={() => router.push('/friends')}><T v="mid" style={{ flex: 1 }}>Friends</T><Icon name="next" color={C.soft} /></Row>
          </View>
        </>}
      </View>
    </ScrollView>
  );
}
