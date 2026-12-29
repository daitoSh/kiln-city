import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Bar, Button, Chips, Icon, join, NutrientRow, Row, Sheet, T } from '@/components/ui';
import { tap } from '@/lib/feedback';
import { findFood, FOODS, SOURCE } from '@/lib/foods';
import { fillers, fmt, GROUPS, INFO, LIMITS, lowIn, richIn, scale, type Food } from '@/lib/nutrients';
import { mealNow, MEALS, useStore, type Meal } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

const STEPS = [0.5, 1, 1.5, 2, 3, 4];

export default function FoodScreen() {
  const { id, meal: m, log: logId } = useLocalSearchParams<{ id: string; meal?: Meal; log?: string }>();
  const { home, mine, recent, act, sum, partial, game, pal, day } = useStore();
  const log = home?.logs.find((l) => l.id === logId);
  const known = findFood(id, mine);
  const [frozen] = useState<Food | undefined>(() => known ?? (log && { id: 'gone', name: log.name, alt: '', cat: '', unit: 'serving', g: Math.round(log.grams), diet: 0, src: 'My food', n: scale(log.n, 10000 / log.grams) }));
  const food = known ?? frozen;
  const [grams, setGrams] = useState(() => String(Math.round(Number(log?.grams ?? recent.find((r) => r.food_id === id)?.grams ?? food?.g ?? 100))));
  const [meal, setMeal] = useState<Meal>(log?.meal ?? m ?? mealNow());
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [all, setAll] = useState(false);
  const g = Number(grams.replace(',', '.')) || 0;
  const n = useMemo(() => (food ? scale(food.n, g) : {}), [food, g]);
  if (!home || !food) return <Sheet title="Food not found"><T color={C.soft}>It may have been deleted.</T></Sheet>;
  const { need, limit } = home.targets;
  const rich = richIn(n, need).slice(0, 4);
  const poor = lowIn(n, need, 0.6).slice(0, 5);
  const ok = g > 0 && g <= 5000;

  const save = async () => {
    setBusy(true);
    const r = log
      ? await act(() => supabase.from('logs').update({ grams: g, meal }).eq('id', log.id), { quiet: true })
      : await act(() => supabase.from('logs').insert({ food_id: food.id, grams: g, meal, day: day ?? home.today }));
    setBusy(false);
    if (r.ok) log ? router.back() : setDone(true);
  };
  const remove = async () => {
    setBusy(true);
    const { ok } = await act(() => supabase.from('logs').delete().eq('id', log!.id), { quiet: true });
    setBusy(false);
    if (ok) router.back();
  };

  if (done) {
    const low = lowIn(sum, need).filter((k) => !partial.has(k));
    const ideas = fillers(FOODS, low, sum, need, home.profile.diet, 3);
    const left = (need.kcal ?? 0) - (sum.kcal ?? 0);
    return (
      <Sheet title="Logged" footer={<View style={{ flexDirection: 'row', gap: 10 }}><Button kind="line" title="Add more" style={{ flex: 1 }} onPress={() => router.back()} /><Button title="Done" style={{ flex: 1 }} onPress={() => router.dismissAll()} /></View>}>
        <Animated.View entering={FadeInDown.duration(260)} style={{ gap: 4 }}>
          <T v="bold">{food.name}, {fmt(g)} g</T>
          <T color={C.soft}>{game ? `${fmt(n.kcal)} kcal, ` : ''}{fmt(n.protein)} g protein</T>
        </Animated.View>
        <Gives rich={rich} poor={poor} />
        <View>
          <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Your day now</T>
          {game && <Row><T style={{ flex: 1 }}>Calories</T><T v="bold">{fmt(Math.abs(left))} kcal {left < 0 ? 'over' : 'left'}</T></Row>}
          <Row><T style={{ flex: 1 }}>Protein</T><T v="bold">{(sum.protein ?? 0) >= need.protein! ? 'Target hit' : `${fmt(need.protein! - (sum.protein ?? 0))} g to go`}</T></Row>
          <Row><T style={{ flex: 1 }}>Still low in</T><T v="bold" style={{ flexShrink: 1, textAlign: 'right' }}>{low.length ? join(low.slice(0, 3)) : 'Nothing'}</T></Row>
        </View>
        {ideas.length > 0 && <View>
          <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>To fill the gaps</T>
          {ideas.map(({ food: f, key }) => <Row key={f.id} onPress={() => router.replace({ pathname: '/food/[id]', params: { id: f.id, meal } })}><View style={{ flex: 1 }}><T v="mid">{f.name}</T><T v="small" color={C.soft}>For {join([key]).replace(/^(?!Vitamin)./, (x) => x.toLowerCase())}</T></View><Icon name="plus" color={C.soft} /></Row>)}
        </View>}
      </Sheet>
    );
  }

  const bump = (by: number) => { tap(); setGrams(String(Math.max(5, Math.round(g + by)))); };
  return (
    <Sheet title={food.name} footer={<View style={{ flexDirection: 'row', gap: 10 }}>
      {log && <Button kind="line" icon="trash" label="Delete" style={{ width: 58, paddingHorizontal: 0 }} disabled={busy} onPress={remove} />}
      <Button title={log ? 'Save' : `Add to ${MEALS.find((x) => x.id === meal)!.label.toLowerCase()}`} busy={busy} disabled={!ok} style={{ flex: 1 }} onPress={save} />
    </View>}>
      {food.alt ? <T color={C.soft} style={{ marginTop: -10 }}>{food.alt}</T> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <Step label="Less" name="−" onPress={() => bump(-(food.g < 60 ? 5 : 10))} />
        <View style={{ flexDirection: 'row', alignItems: 'baseline', flex: 1, justifyContent: 'center' }}>
          <TextInput accessibilityLabel="Weight in grams" value={grams} onChangeText={(v) => setGrams(v.replace(/[^\d.,]/g, '').slice(0, 6))} keyboardType="decimal-pad" selectTextOnFocus maxFontSizeMultiplier={1.1}
            style={[{ color: C.ink, fontFamily: F.title, fontSize: 60, textAlign: 'right', minWidth: 60, width: Math.max(1, grams.length) * 31 + 10, padding: 0 }, { outlineStyle: 'none' } as object]} />
          <T v="bold"> g</T>
        </View>
        <Step label="More" name="+" onPress={() => bump(food.g < 60 ? 5 : 10)} />
      </View>
      <Chips items={STEPS.map((x) => ({ id: Math.round(x * food.g), label: `${x === 0.5 ? '½' : x === 1.5 ? '1½' : x} ${food.unit}` }))} value={Math.round(g)} onChange={(v) => setGrams(String(v))} />
      <T v="small" color={C.soft}>Weighing it is the most exact way. Your last amount is remembered for next time.</T>
      <Chips fit items={MEALS} value={meal} onChange={setMeal} />
      <View style={{ flexDirection: 'row', backgroundColor: C.raised, borderRadius: 6, paddingVertical: 14 }}>
        {([...(game ? ['kcal'] : []), 'protein', 'carbs', 'fat'] as const).map((k) => (
          <View key={k} style={{ flex: 1, alignItems: 'center' }}><T v="title" style={{ fontSize: 26, lineHeight: 36 }}>{fmt(n[k as 'kcal'])}</T><T v="small" color={C.soft}>{k === 'kcal' ? 'kcal' : `${k} g`}</T></View>
        ))}
      </View>
      <Gives rich={rich} poor={poor} />
      <View>
        <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Share of your day</T>
        {(all ? [...GROUPS.flatMap((x) => x.keys), ...LIMITS] : (['protein', 'fibre', 'iron', 'calcium', 'vitc'] as const)).map((k) => <NutrientRow key={k} k={k} n={n} need={need} limit={limit} compact />)}
        <Button kind="quiet" title={all ? 'Show less' : 'Show all nutrients'} onPress={() => setAll(!all)} />
      </View>
      <T v="small" color={C.soft}>Source: {SOURCE[food.src] ?? food.src}.</T>
    </Sheet>
  );
}

function Gives({ rich, poor }: { rich: (keyof typeof INFO)[]; poor: (keyof typeof INFO)[] }) {
  if (!rich.length && !poor.length) return null;
  return (
    <View style={{ gap: 6 }}>
      {rich.length > 0 && <T><T v="bold">Good for: </T>{join(rich)}</T>}
      {poor.length > 0 && <T><T v="bold">Lacks: </T>{join(poor)}</T>}
    </View>
  );
}
function Step({ label, name, onPress }: { label: string; name: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width: 58, height: 58, borderRadius: 4, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.raised : 'transparent' })}><T v="title" style={{ lineHeight: 36, fontFamily: F.mid }}>{name}</T></Pressable>;
}
