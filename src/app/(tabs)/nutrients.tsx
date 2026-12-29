import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chips, Icon, join, NutrientRow, Row, T } from '@/components/ui';
import { FOODS } from '@/lib/foods';
import { fillers, GROUPS, INFO, LIMITS, lowIn, type Nutrients } from '@/lib/nutrients';
import { dayName, mealNow, useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

export default function NutrientsTab() {
  const { home, sum, partial } = useStore();
  const ins = useSafeAreaInsets();
  const [view, setView] = useState<'day' | 'week'>('day');
  const [week, setWeek] = useState<Nutrients | null>(null);
  useEffect(() => {
    if (view === 'week') supabase.rpc('history', { days: 8 }).then(({ data }) => setWeek((data?.average as Nutrients) ?? {}));
  }, [view, home]);
  const n = view === 'day' ? sum : week ?? {};
  const need = home?.targets.need ?? {};
  const limit = home?.targets.limit ?? {};
  const low = useMemo(() => lowIn(n, need).filter((k) => view === 'week' || !partial.has(k)), [n, need, partial, view]);
  const ideas = useMemo(() => fillers(FOODS, low, n, need, home?.profile.diet ?? 0), [low, n, need, home?.profile.diet]);
  if (!home) return null;
  const any = (n.kcal ?? 0) > 0;
  return (
    <ScrollView contentContainerStyle={{ paddingTop: ins.top + 14, paddingHorizontal: 20, paddingBottom: 32, gap: 24 }}>
      <T v="title" style={{ fontSize: 34, lineHeight: 46 }}>Nutrients</T>
      <Chips items={[{ id: 'day', label: dayName(home.day, home.today) }, { id: 'week', label: 'Last 7 days, average' }]} value={view} onChange={setView} />
      {!any ? <T color={C.soft}>{view === 'day' ? 'Log a meal to see what it gives you and what is missing.' : 'Log a few days to see your weekly average.'}</T> : (
        <View style={{ gap: 6 }}>
          <T v="bold">{low.length ? `Low in ${join(low.slice(0, 4))}` : 'Nothing is falling behind'}</T>
          <T color={C.soft}>{low.length ? 'Compared with how much you have eaten so far.' : 'Your nutrients are keeping pace with your food.'}</T>
        </View>
      )}
      {any && ideas.length > 0 && (
        <View>
          <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Good next bites</T>
          {ideas.map(({ food, key }) => (
            <Row key={food.id} onPress={() => router.push({ pathname: '/food/[id]', params: { id: food.id, meal: mealNow() } })}>
              <View style={{ flex: 1 }}><T v="mid">{food.name}</T><T v="small" color={C.soft}>{food.g} g gives {Math.round(((food.n[key] ?? 0) * food.g) / need[key]!)}% of your {INFO[key].label.replace(/ \(.*\)/, '').replace(/^(?!Vitamin)./, (x) => x.toLowerCase())}</T></View><Icon name="plus" color={C.soft} />
            </Row>
          ))}
        </View>
      )}
      {GROUPS.map((g) => (
        <View key={g.title}>
          <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>{g.title}</T>
          {g.keys.map((k) => <NutrientRow key={k} k={k} n={n} need={need} limit={limit} unknown={view === 'day' && partial.has(k)} />)}
        </View>
      ))}
      <View><T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Keep under</T>{LIMITS.map((k) => <NutrientRow key={k} k={k} n={n} need={need} limit={limit} />)}</View>
      <T v="small" color={C.soft}>Needs follow ICMR-NIN 2020 for Indian adults. The Indian databank has no B12 values, so “at least” means some of today’s food was not measured. Vitamin A in Indian dishes is an estimate. If a level worries you, a blood test and a doctor will tell you more than any app.</T>
    </ScrollView>
  );
}
