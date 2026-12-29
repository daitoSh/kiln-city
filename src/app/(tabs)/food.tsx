import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar, Button, Icon, Row, T } from '@/components/ui';
import { fmt } from '@/lib/nutrients';
import { dayName, MEALS, shift, useStore } from '@/lib/store';
import { C } from '@/lib/theme';

export default function Diary() {
  const { home, game, setDay, sum } = useStore();
  const ins = useSafeAreaInsets();
  if (!home) return null;
  const { today, day, logs, targets, workouts } = home;
  const arrow = (name: string, label: string, by: number, off = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={() => setDay(shift(day, by))} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.25 : 1 }}><Icon name={name} /></Pressable>
  );
  return (
    <ScrollView contentContainerStyle={{ paddingTop: ins.top + 8, paddingHorizontal: 20, paddingBottom: 32, gap: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: -12 }}>
        {arrow('back', 'Previous day', -1)}<T v="title" style={{ flex: 1, textAlign: 'center' }}>{dayName(day, today)}</T>{arrow('next', 'Next day', 1, day >= today)}
      </View>
      <View style={{ gap: 12 }}>
        {game && <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="bold">{fmt(sum.kcal ?? 0)} kcal</T><T color={C.soft}>of {fmt(targets.need.kcal)}</T></View>
          <Bar value={(sum.kcal ?? 0) / targets.need.kcal!} height={12} label="Calories" />
        </View>}
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {(['protein', 'carbs', 'fat'] as const).map((k) => (
            <View key={k} style={{ flex: 1, gap: 5 }}>
              <T v="small" color={C.soft}>{k[0].toUpperCase() + k.slice(1)}</T><T v="mid">{fmt(sum[k] ?? 0)} / {fmt(targets.need[k])} g</T><Bar value={(sum[k] ?? 0) / targets.need[k]!} height={5} color={C.ink} label={k} />
            </View>
          ))}
        </View>
      </View>
      {MEALS.map((m) => {
        const list = logs.filter((l) => l.meal === m.id);
        return (
          <View key={m.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>{m.label}</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {game && list.length > 0 && <T color={C.soft}>{fmt(list.reduce((a, l) => a + Number(l.kcal), 0))} kcal</T>}
                <Pressable accessibilityRole="button" accessibilityLabel={`Add to ${m.label}`} onPress={() => router.push({ pathname: '/add', params: { meal: m.id } })} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -12 }}><Icon name="plus" /></Pressable>
              </View>
            </View>
            {list.map((l) => (
              <Row key={l.id} label={`${l.name}, ${fmt(Number(l.grams))} grams. Edit`} onPress={() => router.push({ pathname: '/food/[id]', params: { id: l.food_id ?? 'gone', log: l.id } })}>
                <View style={{ flex: 1 }}><T v="mid">{l.name}</T><T v="small" color={C.soft}>{fmt(Number(l.grams))} g{game ? '' : `, ${fmt(Number(l.protein))} g protein`}</T></View>
                {game && <T v="mid">{fmt(Number(l.kcal))}</T>}<Icon name="next" size={18} color={C.soft} />
              </Row>
            ))}
            {!list.length && <View style={{ borderTopWidth: 1, borderColor: C.line, paddingVertical: 10 }}><T color={C.soft}>Nothing yet</T></View>}
          </View>
        );
      })}
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Movement</T>
          <Pressable accessibilityRole="button" accessibilityLabel="Log a workout" onPress={() => router.push('/workout')} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -12 }}><Icon name="plus" /></Pressable>
        </View>
        {workouts.map((w) => <Row key={w.id} onPress={() => router.push({ pathname: '/workout', params: { id: w.id, kind: w.kind, minutes: w.minutes } })}><T v="mid" style={{ flex: 1 }}>{w.kind}</T><T color={C.soft}>{w.minutes} min</T></Row>)}
        {!workouts.length && <View style={{ borderTopWidth: 1, borderColor: C.line, paddingVertical: 10 }}><T color={C.soft}>Nothing yet</T></View>}
      </View>
      {day < shift(today, -1) && game && <T v="small" color={C.soft}>Only today and yesterday earn XP. Older days still count towards your nutrition history.</T>}
      <Button title="Add food" icon="plus" onPress={() => router.push('/add')} />
    </ScrollView>
  );
}
