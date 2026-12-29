import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DayBars, WeightLine } from '@/components/charts';
import { Consistency } from '@/components/consistency';
import { Button, Icon, Row, T } from '@/components/ui';
import { fmt } from '@/lib/nutrients';
import { niceDate, useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

type History = { days: { day: string; kcal: number; protein: number }[]; weights: { day: string; kg: number }[] };
export default function Goals() {
  const { home, game } = useStore();
  const ins = useSafeAreaInsets();
  const [h, setH] = useState<History | null>(null);
  useEffect(() => { supabase.rpc('history', { days: 90 }).then(({ data }) => data && setH(data as History)); }, [home]);
  if (!home) return null;
  const { profile: p, targets: t, today } = home;
  const verb = p.goal === 'lose' ? 'Lose' : 'Gain';
  const gap = p.target_kg ? Math.abs(p.target_kg - p.weight_kg) : 0;
  return (
    <ScrollView contentContainerStyle={{ paddingTop: ins.top + 14, paddingHorizontal: 20, paddingBottom: 32, gap: 26 }}>
      <View style={{ gap: 4 }}>
        <T v="title" style={{ fontSize: 34, lineHeight: 46 }}>
          {p.goal === 'maintain' ? `Stay strong at ${p.weight_kg} kg` : t.notes.includes('reached') ? `You reached ${p.target_kg} kg` : `${verb} ${gap.toFixed(1)} kg${t.eta && game ? ` by ${niceDate(t.eta)}` : ''}`}
        </T>
        {t.notes.includes('slower') && <T color={C.soft}>Your date was sooner than your body can safely manage, so the plan uses the fastest healthy pace.</T>}
        {t.notes.includes('underweight') && <T color={C.soft}>That goal is below a healthy weight for your height, so your target stays at maintenance. A doctor or dietitian can help you plan from here.</T>}
        {t.notes.includes('reached') && <T color={C.soft}>Switch to maintaining when you are ready.</T>}
      </View>
      <View>
        <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Every day</T>
        {game && <Row><T style={{ flex: 1 }}>Calories</T><T v="bold">{fmt(t.need.kcal)} kcal</T></Row>}
        <Row><T style={{ flex: 1 }}>Protein</T><T v="bold">{fmt(t.need.protein)} g</T></Row>
        <Row><T style={{ flex: 1 }}>Carbs</T><T v="bold">{fmt(t.need.carbs)} g</T></Row>
        <Row><T style={{ flex: 1 }}>Fat</T><T v="bold">{fmt(t.need.fat)} g</T></Row>
        <Row><T style={{ flex: 1 }}>Fibre</T><T v="bold">{fmt(t.need.fibre)} g</T></Row>
        <Row><T style={{ flex: 1 }}>Water</T><T v="bold">{fmt(t.need.water)} ml</T></Row>
      </View>
      <View style={{ gap: 10 }}><T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Consistency</T><Consistency /></View>
      {game && <View style={{ backgroundColor: C.raised, borderRadius: 6, padding: 16, gap: 6 }}>
        <T v="bold">{t.measured ? 'Measured from your own data' : 'Getting more precise'}</T>
        <T color={C.soft}>{t.measured
          ? `Your logs and weight show you burn about ${fmt(t.maintenance)} kcal a day. That already corrects for logging errors.`
          : `You burn about ${fmt(t.maintenance)} kcal a day by formula. Log 14 days and weigh in at least 4 times over 2 weeks, and the app works out your real number.`}</T>
      </View>}
      {h && game && h.days.length > 0 && <View style={{ gap: 10 }}><T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Last two weeks</T><DayBars days={h.days} today={today} goal={t.need.kcal!} /></View>}
      <View style={{ gap: 10 }}>
        <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Weight</T>
        {h && h.weights.length > 1 ? <WeightLine data={h.weights} goal={p.target_kg} /> : <T color={C.soft}>{p.weight_kg} kg now. Weigh in once or twice a week, in the morning, to see your trend.</T>}
        <Button kind="line" title="Add weight" icon="plus" onPress={() => router.push('/weight')} />
      </View>
      <View>
        <Row onPress={() => router.push('/profile')}><T v="mid" style={{ flex: 1 }}>Change goal and details</T><Icon name="next" color={C.soft} /></Row>
        <Row onPress={() => router.push('/settings')}><T v="mid" style={{ flex: 1 }}>Settings</T><Icon name="next" color={C.soft} /></Row>
      </View>
      <T v="small" color={C.soft}>For healthy adults. If you are pregnant, breastfeeding, have a medical condition or a history of disordered eating, please set targets with a professional.</T>
    </ScrollView>
  );
}
