import { useState } from 'react';
import { View } from 'react-native';
import { Bar, Button, Field, Sheet, T } from '@/components/ui';
import { fmt } from '@/lib/nutrients';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

export default function Water() {
  const { home, act, say } = useStore();
  const [ml, setMl] = useState('');
  const [goal, setGoal] = useState(home?.profile.water_goal ? String(home.profile.water_goal) : '');
  const [busy, setBusy] = useState(false);
  if (!home) return null;
  const need = home.targets.need.water!;
  const add = async (amount: number) => { setBusy(true); await act(() => supabase.rpc('add_water', { d: home.day, amount }), { quiet: true }); setBusy(false); };
  const n = Math.round(Number(ml));
  const g = goal.trim() ? Math.round(Number(goal)) : null;
  const goalOk = g === null || (g >= 1000 && g <= 5000);
  return (
    <Sheet title="Water">
      <View style={{ gap: 8 }}>
        <T v="title" style={{ fontSize: 44, lineHeight: 58 }}>{fmt(home.water)} ml</T>
        <Bar value={home.water / need} height={12} label="Water" />
        <T color={C.soft}>{home.water >= need ? 'Goal reached. Drink when you are thirsty from here.' : `${fmt(need - home.water)} ml to go of ${fmt(need)}`}</T>
        {home.water > Math.max(need * 1.6, 4000) && <T>That is a lot for one day. Very large amounts of water can be dangerous, so slow down. Get medical help if you feel sick, confused or have a bad headache.</T>}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="+250" label="Add 250 ml" disabled={busy} style={{ flex: 1 }} onPress={() => add(250)} />
        <Button title="+500" label="Add 500 ml" disabled={busy} style={{ flex: 1 }} onPress={() => add(500)} />
        <Button kind="line" title="−250" label="Remove 250 ml" disabled={busy || !home.water} style={{ flex: 1 }} onPress={() => add(-250)} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
        <Field label="Other amount" suffix="ml" value={ml} onChangeText={setMl} keyboardType="number-pad" style={{ flex: 1 }} />
        <Button title="Add" disabled={busy || !(n >= 10 && n <= 2000)} onPress={async () => { await add(n); setMl(''); }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
        <Field label="My own daily goal" suffix="ml" placeholder="Automatic" value={goal} onChangeText={setGoal} keyboardType="number-pad" style={{ flex: 1 }} />
        <Button kind="line" title="Save" disabled={busy || !goalOk} onPress={async () => { const { ok } = await act(() => supabase.from('profiles').update({ water_goal: g }).eq('id', home.profile.id), { quiet: true }); if (ok) say('Water goal saved'); }} />
      </View>
      <T v="small" color={C.soft}>The automatic goal is about 30 ml per kg of body weight, plus extra for workouts you log. It is a guide, not a rule: heat, sweat and food change it. Goals can be 1,000 to 5,000 ml. If you have a heart or kidney condition, follow your doctor’s limit.</T>
    </Sheet>
  );
}
